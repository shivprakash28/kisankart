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
      where: { userId: req.user.id },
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

    // Check if this is the user's first address
    const existingCount = await prisma.address.count({
      where: { userId: req.user.id },
    });

    const isDefault = existingCount === 0 ? true : !!data.isDefault;

    // If setting as default, unset all others
    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }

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
        isDefault,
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
      where: { id: addressId, userId: req.user.id },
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

    // If changing isDefault to true, unset others
    if (data.isDefault === true) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }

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
        isDefault: data.isDefault !== undefined ? data.isDefault : existing.isDefault,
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
      where: { id: addressId, userId: req.user.id },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Address not found' });
      return;
    }

    await prisma.address.delete({
      where: { id: addressId },
    });

    // If deleted address was default, make another address default if available
    if (existing.isDefault) {
      const nextAddress = await prisma.address.findFirst({
        where: { userId: req.user.id },
      });
      if (nextAddress) {
        await prisma.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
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
