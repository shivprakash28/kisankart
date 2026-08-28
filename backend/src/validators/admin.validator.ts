import { z } from 'zod';
import { VerificationStatus, ProductStatus } from '@prisma/client';

export const userStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive status is required' }),
});

export const sellerStatusSchema = z.object({
  verificationStatus: z.nativeEnum(VerificationStatus, {
    errorMap: () => ({ message: 'Invalid verification status specified' }),
  }),
});

export const productStatusSchema = z.object({
  status: z.nativeEnum(ProductStatus, {
    errorMap: () => ({ message: 'Invalid product status specified' }),
  }),
});
