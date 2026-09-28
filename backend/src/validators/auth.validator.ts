import { z } from 'zod';
import { Role } from '@prisma/client';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  role: z.enum([Role.FARMER, Role.SELLER], {
    errorMap: () => ({ message: 'Role must be either FARMER or SELLER' }),
  }),
  name: z.string().min(2, 'Name must be at least 2 characters long').optional(),
  businessName: z.string().min(2, 'Business Name must be at least 2 characters long').optional(),
  phoneNumber: z.string().min(10, 'Phone number must be at least 10 digits'),
  address: z.string().min(5, 'Address must be at least 5 characters long').optional(),
}).refine((data) => {
  if (data.role === Role.FARMER) {
    return !!data.name;
  }
  return true;
}, {
  message: 'Name is required for FARMER profile',
  path: ['name'],
}).refine((data) => {
  if (data.role === Role.SELLER) {
    return !!data.businessName && !!data.address;
  }
  return true;
}, {
  message: 'Business name and business address are required for SELLER profile',
  path: ['businessName'],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  resetCode: z.string().trim().regex(/^\d{6}$/, 'Reset code must be exactly 6 digits').optional(),
  token: z.string().trim().min(4, 'Reset code or token is required').optional(),
  code: z.string().trim().min(4, 'Reset code or token is required').optional(),
  otp: z.string().trim().min(4, 'Reset code or token is required').optional(),
  verificationId: z.string().optional(),
  newPassword: z.string().min(6, 'Password must be at least 6 characters long'),
}).refine((data) => !!(data.resetCode || data.token || data.code || data.otp), {
  message: 'Reset code is required',
  path: ['resetCode'],
});
