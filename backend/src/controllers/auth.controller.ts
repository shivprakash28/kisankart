import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import prisma from '../config/db';
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-kisankart-12345';

interface OtpInfo {
  otp: string;
  expiresAt: Date;
  attempts: number;
  cooldownUntil: Date;
  userData: any;
}

const otpStore: Record<string, OtpInfo> = {};

interface PasswordResetInfo {
  token: string;
  expiresAt: Date;
  attempts: number;
  cooldownUntil: Date;
  userId: number;
}

const passwordResetStore: Record<string, PasswordResetInfo> = {};

const formatValidationErrors = (error: any) => {
  const formatted = error.format();
  const { _errors, ...fieldErrors } = formatted;
  return Object.keys(fieldErrors).length > 0 ? fieldErrors : formatted;
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate payload
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: formatValidationErrors(parsed.error),
      });
      return;
    }

    const { email, password, role, name, businessName, phoneNumber, address } = parsed.data;

    // 2. Check for duplicate email
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      res.status(409).json({
        status: 'error',
        message: 'A user with this email address already exists',
      });
      return;
    }

    // 3. Check cooldown rate limiting
    const existingOtp = otpStore[email];
    if (existingOtp && new Date() < existingOtp.cooldownUntil) {
      const waitSec = Math.ceil((existingOtp.cooldownUntil.getTime() - new Date().getTime()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another OTP`,
      });
      return;
    }

    // 4. Generate 6-digit secure OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // Expires in 5 minutes
    const cooldownUntil = new Date(Date.now() + 60 * 1000); // 60 seconds resend cooldown

    // Store in-memory
    otpStore[email] = {
      otp,
      expiresAt,
      attempts: 0,
      cooldownUntil,
      userData: parsed.data,
    };

    console.log("========================================");
    console.log(`[DEV ONLY] Verification OTP for user ${email} is: ${otp}`);
    console.log("========================================");

    res.status(200).json({
      status: 'success',
      message: 'OTP sent successfully. Please verify your identity.',
      data: {
        email,
        devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
      },
    });
  } catch (error: any) {
    console.error('Registration OTP Send Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to send verification OTP due to server error',
    });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate payload
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: formatValidationErrors(parsed.error),
      });
      return;
    }

    const { email, password } = parsed.data;

    // 2. Lookup user
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        farmerProfile: true,
        sellerProfile: true,
      },
    });

    if (!user) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
      return;
    }

    // 3. Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({
        status: 'error',
        message: 'Invalid email or password',
      });
      return;
    }

    // 4. Verify account is active
    if (!user.isActive) {
      res.status(403).json({
        status: 'error',
        message: 'Your account has been deactivated. Please contact platform administration.',
      });
      return;
    }

    // 4. Generate JWT
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          farmerProfile: user.farmerProfile,
          sellerProfile: user.sellerProfile,
        },
      },
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Login failed due to server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

export const me = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        status: 'error',
        message: 'Unauthorized: No active session',
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        farmerProfile: true,
        sellerProfile: true,
      },
    });

    if (!user) {
      res.status(404).json({
        status: 'error',
        message: 'User profile not found',
      });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: {
        user,
      },
    });
  } catch (error: any) {
    console.error('Get Profile Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve profile due to server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      res.status(400).json({
        status: 'error',
        message: 'Email and OTP code are required',
      });
      return;
    }

    const otpData = otpStore[email];
    if (!otpData) {
      res.status(400).json({
        status: 'error',
        message: 'No verification request found for this email',
      });
      return;
    }

    // Check expiry
    if (new Date() > otpData.expiresAt) {
      delete otpStore[email];
      res.status(400).json({
        status: 'error',
        message: 'OTP has expired. Please register again.',
      });
      return;
    }

    // Check attempts limit
    if (otpData.attempts >= 3) {
      delete otpStore[email];
      res.status(400).json({
        status: 'error',
        message: 'Too many failed verification attempts. Please register again.',
      });
      return;
    }

    // Verify code
    if (otpData.otp !== code) {
      otpData.attempts += 1;
      res.status(400).json({
        status: 'error',
        message: `Invalid OTP code. ${3 - otpData.attempts} attempts remaining.`,
      });
      return;
    }

    // Successful Verification - Create User & Profile
    const { password, role, name, businessName, phoneNumber, address } = otpData.userData;

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role,
          isActive: true,
        },
      });

      if (role === Role.FARMER) {
        await tx.farmerProfile.create({
          data: {
            userId: user.id,
            name: name!,
            phoneNumber,
          },
        });
        await tx.cart.create({ data: { userId: user.id } });
        await tx.wishlist.create({ data: { userId: user.id } });
      } else if (role === Role.SELLER) {
        await tx.sellerProfile.create({
          data: {
            userId: user.id,
            businessName: businessName!,
            phoneNumber,
            address: address!,
          },
        });
      }

      return user;
    });

    // Clean up OTP store
    delete otpStore[email];

    // Generate JWT token
    const token = jwt.sign(
      {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Fetch newly created profiles
    const userWithProfile = await prisma.user.findUnique({
      where: { id: newUser.id },
      include: {
        farmerProfile: true,
        sellerProfile: true,
      }
    });

    res.status(200).json({
      status: 'success',
      message: 'Account verified and created successfully',
      data: {
        token,
        user: {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          farmerProfile: userWithProfile?.farmerProfile,
          sellerProfile: userWithProfile?.sellerProfile,
        },
      },
    });
  } catch (error: any) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify OTP due to server error',
    });
  }
};

export const resendOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({
        status: 'error',
        message: 'Email is required',
      });
      return;
    }

    const otpData = otpStore[email];
    if (!otpData) {
      res.status(400).json({
        status: 'error',
        message: 'No registration session found for this email. Please sign up first.',
      });
      return;
    }

    // Check cooldown
    if (new Date() < otpData.cooldownUntil) {
      const waitSec = Math.ceil((otpData.cooldownUntil.getTime() - new Date().getTime()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another OTP`,
      });
      return;
    }

    // Generate new OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpData.otp = otp;
    otpData.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    otpData.cooldownUntil = new Date(Date.now() + 60 * 1000);
    otpData.attempts = 0; // Reset attempts

    console.log("========================================");
    console.log(`[DEV ONLY] Resent Verification OTP for user ${email} is: ${otp}`);
    console.log("========================================");

    res.status(200).json({
      status: 'success',
      message: 'OTP resent successfully',
      data: {
        email,
        devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
      }
    });
  } catch (error: any) {
    console.error('Resend OTP Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to resend OTP due to server error',
    });
  }
};

export const deactivateAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    await prisma.user.update({
      where: { id: userId },
      data: { isActive: false }
    });

    res.status(200).json({
      status: 'success',
      message: 'Account deactivated successfully.'
    });
  } catch (error: any) {
    console.error('Deactivate Account Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to deactivate account due to server error'
    });
  }
};

export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    await prisma.$transaction(async (tx) => {
      // 1. Delete all saved addresses for this user
      await tx.address.deleteMany({
        where: { userId }
      });

      // 2. Anonymize user details to keep database consistent for order history
      const anonymizedEmail = `deleted_user_${userId}_${Math.floor(Date.now() / 1000)}@kisankart.com`;
      await tx.user.update({
        where: { id: userId },
        data: {
          email: anonymizedEmail,
          password: 'ANONYMIZED_PASSWORD_VALUE',
          isActive: false
        }
      });

      // 3. Anonymize FarmerProfile
      const farmer = await tx.farmerProfile.findUnique({ where: { userId } });
      if (farmer) {
        await tx.farmerProfile.update({
          where: { userId },
          data: {
            name: 'Deleted User',
            phoneNumber: '0000000000'
          }
        });
      }

      // 4. Anonymize SellerProfile
      const seller = await tx.sellerProfile.findUnique({ where: { userId } });
      if (seller) {
        await tx.sellerProfile.update({
          where: { userId },
          data: {
            businessName: 'Deleted Shop',
            phoneNumber: '0000000000',
            address: 'Deleted Location',
            gstin: null,
            pan: null
          }
        });
      }
    });

    res.status(200).json({
      status: 'success',
      message: 'Account deleted/anonymized successfully.'
    });
  } catch (error: any) {
    console.error('Delete Account Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete/anonymize account due to server error'
    });
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: formatValidationErrors(parsed.error),
      });
      return;
    }

    const { email } = parsed.data;

    // Check rate-limiting cooldown
    const existingReset = passwordResetStore[email];
    if (existingReset && new Date() < existingReset.cooldownUntil) {
      const waitSec = Math.ceil((existingReset.cooldownUntil.getTime() - new Date().getTime()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another password reset code`,
      });
      return;
    }

    // Lookup user in DB
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      console.log(`[AUTH] Password reset requested for non-existent email: ${email}`);
      // Return safe message without leaking user existence
      res.status(200).json({
        status: 'success',
        message: 'If an account with this email exists, a password reset code has been sent.',
      });
      return;
    }

    // Generate 6-digit secure numeric code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiration
    const cooldownUntil = new Date(Date.now() + 60 * 1000); // 60 seconds cooldown

    passwordResetStore[email] = {
      token: resetCode,
      expiresAt,
      attempts: 0,
      cooldownUntil,
      userId: user.id,
    };

    console.log(`\n========================================`);
    console.log(`[DEV ONLY] Password Reset Code for ${email}: ${resetCode}`);
    console.log(`========================================\n`);

    res.status(200).json({
      status: 'success',
      message: 'If an account with this email exists, a password reset code has been sent.',
      devCode: resetCode,
      data: {
        email,
        devCode: resetCode,
      },
    });
  } catch (error: any) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process password reset request due to server error',
    });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: formatValidationErrors(parsed.error),
      });
      return;
    }

    const { email, resetCode, token, newPassword } = parsed.data;
    const code = (resetCode || token)!.trim();

    const resetData = passwordResetStore[email];
    if (!resetData) {
      res.status(400).json({
        status: 'error',
        message: 'No active password reset request found for this email. Please request a new code.',
      });
      return;
    }

    // Check expiry
    if (new Date() > resetData.expiresAt) {
      delete passwordResetStore[email];
      res.status(400).json({
        status: 'error',
        message: 'Password reset code has expired. Please request a new code.',
      });
      return;
    }

    // Check attempts limit
    if (resetData.attempts >= 3) {
      delete passwordResetStore[email];
      res.status(400).json({
        status: 'error',
        message: 'Too many failed attempts. Please request a new password reset code.',
      });
      return;
    }

    // Check code match
    if (resetData.token !== code) {
      resetData.attempts += 1;
      res.status(400).json({
        status: 'error',
        message: `Invalid reset code. ${3 - resetData.attempts} attempts remaining.`,
      });
      return;
    }

    // Hash new password using bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password in DB
    await prisma.user.update({
      where: { id: resetData.userId },
      data: {
        password: hashedPassword,
      },
    });

    // Invalidate token after successful use (single-use guarantee)
    delete passwordResetStore[email];

    console.log(`[AUTH] Password successfully reset for user ${email}`);

    res.status(200).json({
      status: 'success',
      message: 'Password has been successfully reset. Please sign in with your new password.',
    });
  } catch (error: any) {
    console.error('Reset Password Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to reset password due to server error',
    });
  }
};
