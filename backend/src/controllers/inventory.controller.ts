import { Request, Response } from 'express';
import prisma from '../config/db';
import { inventoryUpdateSchema } from '../validators/catalog.validator';
import { Role } from '@prisma/client';

export const getInventory = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    let whereClause: any = {};

    // Enforce Seller Isolation
    if (req.user.role === Role.SELLER) {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (!seller) {
        res.status(403).json({ status: 'error', message: 'Forbidden: No seller profile' });
        return;
      }
      whereClause.product = {
        sellerId: seller.id,
      };
    }

    const inventory = await prisma.inventory.findMany({
      where: whereClause,
      include: {
        product: {
          select: {
            name: true,
            brand: true,
            price: true,
            unit: true,
            status: true,
            availability: true,
            subcategory: { select: { name: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { inventory } });
  } catch (error: any) {
    console.error('Get Inventory Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve inventory data' });
  }
};

export const updateStock = async (req: Request, res: Response): Promise<void> => {
  try {
    const productId = parseInt(req.params.id);
    if (isNaN(productId)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    // Validate body
    const parsed = inventoryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.format(),
      });
      return;
    }

    const { stock } = parsed.data;

    // Check inventory record exists
    const inventory = await prisma.inventory.findUnique({
      where: { productId },
      include: { product: true },
    });

    if (!inventory) {
      res.status(404).json({ status: 'error', message: 'Inventory record not found for this product' });
      return;
    }

    // Enforce Seller Isolation
    if (req.user.role !== Role.ADMIN) {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });

      if (!seller || inventory.product.sellerId !== seller.id) {
        res.status(403).json({
          status: 'error',
          message: 'Forbidden: You do not have permission to modify another seller\'s inventory stock',
        });
        return;
      }
    }

    // Update stock and update product availability in a transaction
    const updatedInventory = await prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.update({
        where: { productId },
        data: { stock },
      });

      // Update availability based on stock level
      await tx.product.update({
        where: { id: productId },
        data: {
          availability: stock > 0,
        },
      });

      return inv;
    });

    res.status(200).json({
      status: 'success',
      message: 'Inventory stock updated successfully',
      data: { inventory: updatedInventory },
    });
  } catch (error: any) {
    console.error('Update Stock Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update stock quantity' });
  }
};
