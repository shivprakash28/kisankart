import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters long'),
  description: z.string().optional(),
});

export const subcategorySchema = z.object({
  categoryId: z.number({ required_error: 'Category ID is required' }),
  name: z.string().min(2, 'Subcategory name must be at least 2 characters long'),
  description: z.string().optional(),
});

export const productSchema = z.object({
  subcategoryId: z.number({ required_error: 'Subcategory ID is required' }),
  name: z.string().min(2, 'Product name must be at least 2 characters long'),
  description: z.string().min(5, 'Description must be at least 5 characters long'),
  brand: z.string().min(1, 'Brand is required'),
  price: z.number({ required_error: 'Price is required' }).positive('Price must be a positive number'),
  discountPrice: z.number().nonnegative('Discount price cannot be negative').optional(),
  unit: z.string().min(1, 'Unit is required (e.g. kg, packet)'),
  stock: z.number().int('Stock must be an integer').nonnegative('Stock cannot be negative').default(0),
  imageUrl: z.string().url('Invalid image URL format').optional(),
  specifications: z.string().optional(),
}).refine((data) => {
  if (data.discountPrice !== undefined && data.discountPrice > data.price) {
    return false;
  }
  return true;
}, {
  message: 'Discount price must be less than or equal to the standard price',
  path: ['discountPrice'],
});

export const inventoryUpdateSchema = z.object({
  stock: z.number({ required_error: 'Stock count is required' }).int().nonnegative('Stock cannot be negative'),
});

export const productUpdateSchema = z.object({
  subcategoryId: z.number().optional(),
  name: z.string().min(2, 'Product name must be at least 2 characters long').optional(),
  description: z.string().min(5, 'Description must be at least 5 characters long').optional(),
  brand: z.string().min(1, 'Brand is required').optional(),
  price: z.number().positive('Price must be a positive number').optional(),
  discountPrice: z.number().nonnegative('Discount price cannot be negative').optional(),
  unit: z.string().min(1, 'Unit is required').optional(),
  imageUrl: z.string().url('Invalid image URL format').optional(),
  specifications: z.string().optional(),
}).refine((data) => {
  if (data.price !== undefined && data.discountPrice !== undefined && data.discountPrice > data.price) {
    return false;
  }
  return true;
}, {
  message: 'Discount price must be less than or equal to the standard price',
  path: ['discountPrice'],
});
