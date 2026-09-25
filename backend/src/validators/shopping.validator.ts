import { z } from 'zod';
import { OrderStatus } from '@prisma/client';

export const cartItemSchema = z.object({
  productId: z.number({ required_error: 'Product ID is required' }).int().positive(),
  quantity: z.number({ required_error: 'Quantity is required' }).int().positive('Quantity must be at least 1'),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.number({ required_error: 'Quantity is required' }).int().positive('Quantity must be at least 1'),
});

export const wishlistSchema = z.object({
  productId: z.number({ required_error: 'Product ID is required' }).int().positive(),
});

export const orderCreateSchema = z.object({
  addressId: z.number({ required_error: 'addressId is required' }).int().positive(),
  paymentMethod: z.enum(['RAZORPAY', 'COD', 'CASH_ON_DELIVERY']).optional().default('RAZORPAY'),
});

export const orderStatusUpdateSchema = z.object({
  status: z.nativeEnum(OrderStatus, {
    errorMap: () => ({ message: 'Invalid order status specified' }),
  }),
});
