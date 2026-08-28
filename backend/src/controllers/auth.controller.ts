import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import prisma from '../config/db';
import { loginSchema, registerSchema } from '../validators/auth.validator';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-kisankart-12345';

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate payload
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.format(),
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

    // 3. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Perform Transactional registration
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role,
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
        // Scaffolding shopper sessions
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

    res.status(201).json({
      status: 'success',
      message: 'Registration successful',
      data: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Registration Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Registration failed due to server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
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
        errors: parsed.error.format(),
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
          profile: user.role === Role.FARMER ? user.farmerProfile : user.sellerProfile,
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
