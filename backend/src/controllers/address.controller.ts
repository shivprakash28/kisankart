import { Request, Response } from 'express';
import prisma from '../config/db';
import { addressCreateSchema, addressUpdateSchema } from '../validators/address.validator';

export const getAddresses = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id, isDeleted: false },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      status: 'success',
      data: { addresses },
    });
  } catch (err: any) {
    console.error('Error fetching addresses:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch addresses' });
  }
};

export const createAddress = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = addressCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const data = parsed.data;

    const address = await prisma.address.create({
      data: {
        userId: req.user.id,
        fullName: data.fullName,
        mobileNumber: data.mobileNumber,
        street: data.street,
        street2: data.street2,
        city: data.city,
        district: data.district,
        state: data.state,
        postalCode: data.postalCode,
        isDefault: false,
        isDeleted: false,
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Address added successfully',
      data: { address },
    });
  } catch (err: any) {
    console.error('Error creating address:', err);
    res.status(500).json({ status: 'error', message: 'Failed to add address' });
  }
};

export const updateAddress = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const { id } = req.params;
    const addressId = parseInt(id, 10);
    if (isNaN(addressId)) {
      res.status(400).json({ status: 'error', message: 'Invalid address ID' });
      return;
    }

    // Verify ownership
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: req.user.id, isDeleted: false },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Address not found' });
      return;
    }

    const parsed = addressUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const data = parsed.data;

    const address = await prisma.address.update({
      where: { id: addressId },
      data: {
        fullName: data.fullName !== undefined ? data.fullName : existing.fullName,
        mobileNumber: data.mobileNumber !== undefined ? data.mobileNumber : existing.mobileNumber,
        street: data.street !== undefined ? data.street : existing.street,
        street2: data.street2 !== undefined ? data.street2 : existing.street2,
        city: data.city !== undefined ? data.city : existing.city,
        district: data.district !== undefined ? data.district : existing.district,
        state: data.state !== undefined ? data.state : existing.state,
        postalCode: data.postalCode !== undefined ? data.postalCode : existing.postalCode,
        isDefault: false,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Address updated successfully',
      data: { address },
    });
  } catch (err: any) {
    console.error('Error updating address:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update address' });
  }
};

export const deleteAddress = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const { id } = req.params;
    const addressId = parseInt(id, 10);
    if (isNaN(addressId)) {
      res.status(400).json({ status: 'error', message: 'Invalid address ID' });
      return;
    }

    // Verify ownership
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: req.user.id, isDeleted: false },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Address not found' });
      return;
    }

    // Try to hard-delete first
    try {
      await prisma.address.delete({
        where: { id: addressId },
      });
    } catch (err: any) {
      // Fall back to soft-delete if referenced by an order
      await prisma.address.update({
        where: { id: addressId },
        data: { isDeleted: true },
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Address deleted successfully',
    });
  } catch (err: any) {
    console.error('Error deleting address:', err);
    res.status(500).json({ status: 'error', message: 'Failed to delete address' });
  }
};
