import { z } from 'zod';

export const addressCreateSchema = z.object({
  fullName: z.string().min(1, 'Full Name is required'),
  mobileNumber: z.string().regex(/^\d{10}$/, 'Mobile Number must be exactly 10 digits'),
  street: z.string().min(1, 'Address Line 1 is required'),
  street2: z.string().optional().nullable(),
  city: z.string().min(1, 'Village / Town is required'),
  district: z.string().min(1, 'District is required'),
  state: z.string().min(1, 'State is required'),
  postalCode: z.string().regex(/^\d{6}$/, 'PIN Code must be exactly 6 digits'),
  isDefault: z.boolean().optional(),
});

export const addressUpdateSchema = z.object({
  fullName: z.string().min(1, 'Full Name is required').optional(),
  mobileNumber: z.string().regex(/^\d{10}$/, 'Mobile Number must be exactly 10 digits').optional(),
  street: z.string().min(1, 'Address Line 1 is required').optional(),
  street2: z.string().optional().nullable(),
  city: z.string().min(1, 'Village / Town is required').optional(),
  district: z.string().min(1, 'District is required').optional(),
  state: z.string().min(1, 'State is required').optional(),
  postalCode: z.string().regex(/^\d{6}$/, 'PIN Code must be exactly 6 digits').optional(),
  isDefault: z.boolean().optional(),
});
