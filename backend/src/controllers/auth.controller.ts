import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import prisma from '../config/db';
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator';
import axios from 'axios';
import {
  sendMessageCentralOtp,
  validateMessageCentralOtp,
} from '../services/message-central.service';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not configured');
}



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

    // 2. Check for duplicate email in User table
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

    // 3. Check cooldown rate limiting on existing pending registration
    const existingPending = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (existingPending && new Date() < existingPending.resendAvailableAt) {
      const waitSec = Math.ceil((existingPending.resendAvailableAt.getTime() - Date.now()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another OTP`,
      });
      return;
    }

    // 4. Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 5. Send real SMS OTP via Message Central
    const cleanPhoneNumber = phoneNumber.replace(/\D/g, '').slice(-10);
    let otpResponse;
    try {
      otpResponse = await sendMessageCentralOtp(cleanPhoneNumber);
    } catch (smsError: any) {
      console.error('Registration OTP Send Error:', smsError.response?.data || smsError.message || smsError);
      res.status(500).json({
        status: 'error',
        message: 'Failed to send verification SMS. Please check your mobile number and try again.',
      });
      return;
    }

    const verificationId = otpResponse?.data?.verificationId;
    if (!verificationId) {
      console.error('Message Central did not return verificationId:', otpResponse);
      res.status(500).json({
        status: 'error',
        message: 'Failed to obtain verification ID from SMS service. Please try again.',
      });
      return;
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    const resendAvailableAt = new Date(Date.now() + 60 * 1000); // 60 seconds cooldown

    const registrationName = name || businessName || (role === Role.SELLER ? 'Seller' : 'Farmer');

    // 6. Upsert pending registration record
    await prisma.pendingRegistration.upsert({
      where: { email },
      update: {
        passwordHash,
        role,
        name: registrationName,
        businessName: businessName ?? null,
        phoneNumber: cleanPhoneNumber,
        address: address ?? null,
        verificationId,
        expiresAt,
        attempts: 0,
        resendAvailableAt,
      },
      create: {
        email,
        passwordHash,
        role,
        name: registrationName,
        businessName: businessName ?? null,
        phoneNumber: cleanPhoneNumber,
        address: address ?? null,
        verificationId,
        expiresAt,
        attempts: 0,
        resendAvailableAt,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'OTP sent successfully. Please verify your identity.',
      data: {
        email,
      },
    });
  } catch (error: any) {
    console.error('Registration Error:', error.message || error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process registration due to server error',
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

    const pending = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pending || pending.passwordHash === 'PASSWORD_RESET') {
      res.status(400).json({
        status: 'error',
        message: 'No verification request found for this email',
      });
      return;
    }

    // Check expiry
    if (new Date() > pending.expiresAt) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'OTP has expired. Please register again.',
      });
      return;
    }

    // Check attempts limit
    if (pending.attempts >= 3) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'Too many failed verification attempts. Please register again.',
      });
      return;
    }

    // Validate OTP with Message Central
    let validateResult: any;
    try {
      validateResult = await validateMessageCentralOtp(pending.verificationId, code.toString().trim());
    } catch (err: any) {
      if (err.response?.data) {
        validateResult = err.response.data;
      } else {
        console.error('Validate OTP Service Error:', err.message || err);
        res.status(500).json({
          status: 'error',
          message: 'Verification service error. Please try again.',
        });
        return;
      }
    }

    const responseCode = validateResult?.responseCode;
    const verificationStatus = validateResult?.data?.verificationStatus || '';
    const rawMsg = `${validateResult?.message || ''} ${validateResult?.data?.errorMessage || ''}`.toUpperCase();

    const isExpired =
      responseCode === 705 ||
      verificationStatus === 'VERIFICATION_EXPIRED' ||
      rawMsg.includes('EXPIRED');

    if (isExpired) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'OTP has expired. Please register again.',
      });
      return;
    }

    const isSuccess =
      verificationStatus === 'VERIFICATION_COMPLETED' ||
      (responseCode === 200 &&
       verificationStatus !== 'VERIFICATION_FAILED' &&
       !rawMsg.includes('FAIL') &&
       !rawMsg.includes('WRONG') &&
       !rawMsg.includes('INVALID'));

    if (!isSuccess) {
      const newAttempts = pending.attempts + 1;
      if (newAttempts >= 3) {
        await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
        res.status(400).json({
          status: 'error',
          message: 'Too many failed verification attempts. Please register again.',
        });
        return;
      }

      await prisma.pendingRegistration.update({
        where: { email },
        data: { attempts: newAttempts },
      });

      res.status(400).json({
        status: 'error',
        message: `Invalid OTP code. ${3 - newAttempts} attempts remaining.`,
      });
      return;
    }

    // Successful Verification - Create User & Profile in Transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: pending.email,
          password: pending.passwordHash,
          role: pending.role,
          isActive: true,
        },
      });

      if (pending.role === Role.FARMER) {
        await tx.farmerProfile.create({
          data: {
            userId: user.id,
            name: pending.name || 'Farmer',
            phoneNumber: pending.phoneNumber,
          },
        });
        await tx.cart.create({ data: { userId: user.id } });
        await tx.wishlist.create({ data: { userId: user.id } });
      } else if (pending.role === Role.SELLER) {
        await tx.sellerProfile.create({
          data: {
            userId: user.id,
            businessName: pending.businessName || 'Seller Business',
            phoneNumber: pending.phoneNumber,
            address: pending.address || '',
          },
        });
      }

      // Delete the pending registration within the transaction
      await tx.pendingRegistration.delete({
        where: { email: pending.email },
      });

      return user;
    });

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
      },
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
    console.error('Verify OTP Error:', error.message || error);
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

    const pending = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pending || pending.passwordHash === 'PASSWORD_RESET') {
      res.status(400).json({
        status: 'error',
        message: 'No registration session found for this email. Please sign up first.',
      });
      return;
    }

    // Check cooldown
    if (new Date() < pending.resendAvailableAt) {
      const waitSec = Math.ceil((pending.resendAvailableAt.getTime() - Date.now()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another OTP`,
      });
      return;
    }

    // Call Message Central to send a new OTP
    const cleanPhoneNumber = pending.phoneNumber.replace(/\D/g, '').slice(-10);
    let otpResponse;
    try {
      otpResponse = await sendMessageCentralOtp(cleanPhoneNumber);
    } catch (smsError: any) {
      console.error('Resend OTP SMS Error:', smsError.response?.data || smsError.message || smsError);
      res.status(500).json({
        status: 'error',
        message: 'Failed to resend verification SMS. Please try again.',
      });
      return;
    }

    const verificationId = otpResponse?.data?.verificationId;
    if (!verificationId) {
      console.error('Message Central did not return verificationId on resend:', otpResponse);
      res.status(500).json({
        status: 'error',
        message: 'Failed to obtain verification ID from SMS service. Please try again.',
      });
      return;
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    const resendAvailableAt = new Date(Date.now() + 60 * 1000); // 60 seconds cooldown

    await prisma.pendingRegistration.update({
      where: { email },
      data: {
        verificationId,
        expiresAt,
        resendAvailableAt,
        attempts: 0,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'OTP resent successfully',
      data: {
        email,
      },
    });
  } catch (error: any) {
    console.error('Resend OTP Error:', error.message || error);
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

    // Lookup user in DB with role profiles to obtain registered phone number
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        farmerProfile: true,
        sellerProfile: true,
      },
    });

    if (!user) {
      console.log(`[AUTH] Password reset requested for non-existent email: ${email}`);
      // Return safe message without leaking user existence
      res.status(200).json({
        status: 'success',
        message: 'If an account with this email exists, a password reset OTP has been sent.',
      });
      return;
    }

    const phoneNumber = user.farmerProfile?.phoneNumber || user.sellerProfile?.phoneNumber;
    if (!phoneNumber) {
      res.status(400).json({
        status: 'error',
        message: 'No registered mobile phone number found for this account. Please contact support.',
      });
      return;
    }

    const cleanPhoneNumber = phoneNumber.replace(/\D/g, '').slice(-10);
    if (cleanPhoneNumber.length < 10) {
      res.status(400).json({
        status: 'error',
        message: 'Invalid registered phone number format. Please contact support.',
      });
      return;
    }

    // Check rate-limiting cooldown against existing pending reset
    const existingPending = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (existingPending && new Date() < existingPending.resendAvailableAt) {
      const waitSec = Math.ceil((existingPending.resendAvailableAt.getTime() - Date.now()) / 1000);
      res.status(429).json({
        status: 'error',
        message: `Please wait ${waitSec} seconds before requesting another reset code`,
      });
      return;
    }

    // Send real SMS OTP via Message Central
    let otpResponse;
    try {
      otpResponse = await sendMessageCentralOtp(cleanPhoneNumber);
    } catch (smsError: any) {
      console.error('Password Reset OTP Send Error:', smsError.response?.data || smsError.message || smsError);
      res.status(500).json({
        status: 'error',
        message: 'Failed to send verification SMS. Please try again later.',
      });
      return;
    }

    const verificationId = otpResponse?.data?.verificationId || (otpResponse as any)?.verificationId;
    if (!verificationId) {
      console.error('Message Central did not return verificationId for password reset', {
        responseCode: otpResponse?.responseCode,
        message: otpResponse?.message,
        hasVerificationId: Boolean(otpResponse?.data?.verificationId || (otpResponse as any)?.verificationId),
      });
      res.status(500).json({
        status: 'error',
        message: 'Failed to obtain verification ID from SMS service. Please try again.',
      });
      return;
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration
    const resendAvailableAt = new Date(Date.now() + 60 * 1000); // 60 seconds cooldown

    const userName = user.farmerProfile?.name || user.sellerProfile?.businessName || 'User';

    // Store only the Message Central verificationId and reset state in PendingRegistration
    await prisma.pendingRegistration.upsert({
      where: { email },
      update: {
        passwordHash: 'PASSWORD_RESET',
        name: userName,
        role: user.role,
        phoneNumber: cleanPhoneNumber,
        verificationId,
        expiresAt,
        attempts: 0,
        resendAvailableAt,
      },
      create: {
        email,
        passwordHash: 'PASSWORD_RESET',
        name: userName,
        role: user.role,
        phoneNumber: cleanPhoneNumber,
        verificationId,
        expiresAt,
        attempts: 0,
        resendAvailableAt,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'If an account with this email exists, a password reset OTP has been sent.',
      data: {
        email,
        verificationId,
      },
    });
  } catch (error: any) {
    console.error('Forgot Password Error:', error.message || error);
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

    const { email, resetCode, token, code, otp, verificationId: reqVerificationId, newPassword } = parsed.data;
    const otpCode = (resetCode || token || code || otp)!.trim();

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      res.status(400).json({
        status: 'error',
        message: 'No active password reset request found for this email. Please request a new code.',
      });
      return;
    }

    const pending = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pending || pending.passwordHash !== 'PASSWORD_RESET') {
      res.status(400).json({
        status: 'error',
        message: 'No active password reset request found for this email. Please request a new code.',
      });
      return;
    }

    // Check expiry
    if (new Date() > pending.expiresAt) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'Password reset code has expired. Please request a new code.',
      });
      return;
    }

    // Check attempts limit
    if (pending.attempts >= 3) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'Too many failed attempts. Please request a new password reset code.',
      });
      return;
    }

    // Validate OTP using Message Central
    const verificationIdToUse = reqVerificationId || pending.verificationId;
    let validateResult: any;
    try {
      validateResult = await validateMessageCentralOtp(verificationIdToUse, otpCode);
    } catch (err: any) {
      if (err.response?.data) {
        validateResult = err.response.data;
      } else {
        console.error('Validate Reset OTP Error:', err.message || err);
        res.status(500).json({
          status: 'error',
          message: 'Verification service error. Please try again.',
        });
        return;
      }
    }

    const responseCode = validateResult?.responseCode;
    const verificationStatus = validateResult?.data?.verificationStatus || '';
    const rawMsg = `${validateResult?.message || ''} ${validateResult?.data?.errorMessage || ''}`.toUpperCase();

    const isExpired =
      responseCode === 705 ||
      verificationStatus === 'VERIFICATION_EXPIRED' ||
      rawMsg.includes('EXPIRED');

    if (isExpired) {
      await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
      res.status(400).json({
        status: 'error',
        message: 'Password reset OTP has expired. Please request a new code.',
      });
      return;
    }

    const isSuccess =
      verificationStatus === 'VERIFICATION_COMPLETED' ||
      (responseCode === 200 &&
       verificationStatus !== 'VERIFICATION_FAILED' &&
       !rawMsg.includes('FAIL') &&
       !rawMsg.includes('WRONG') &&
       !rawMsg.includes('INVALID'));

    if (!isSuccess) {
      const newAttempts = pending.attempts + 1;
      if (newAttempts >= 3) {
        await prisma.pendingRegistration.delete({ where: { email } }).catch(() => {});
        res.status(400).json({
          status: 'error',
          message: 'Too many failed attempts. Please request a new password reset code.',
        });
        return;
      }

      await prisma.pendingRegistration.update({
        where: { email },
        data: { attempts: newAttempts },
      });

      res.status(400).json({
        status: 'error',
        message: `Invalid reset code. ${3 - newAttempts} attempts remaining.`,
      });
      return;
    }

    // Hash new password using bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password in DB
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
      },
    });

    // Invalidate reset state after successful reset (prevents OTP reuse)
    await prisma.pendingRegistration.delete({
      where: { email },
    }).catch(() => {});

    res.status(200).json({
      status: 'success',
      message: 'Password has been successfully reset. Please sign in with your new password.',
    });
  } catch (error: any) {
    console.error('Reset Password Error:', error.message || error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to reset password due to server error',
    });
  }
};
