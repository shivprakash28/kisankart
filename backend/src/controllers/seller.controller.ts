import { Request, Response } from 'express';
import prisma from '../config/db';
import { OrderStatus, ProductStatus } from '@prisma/client';

export const getSellerDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const sId = seller.id;

    // 1. Total products & Active products
    const totalProducts = await prisma.product.count({ where: { sellerId: sId } });
    const activeProducts = await prisma.product.count({
      where: { sellerId: sId, status: ProductStatus.ACTIVE },
    });

    // 2. Total inventory units
    const inventorySum = await prisma.inventory.aggregate({
      where: {
        product: { sellerId: sId },
      },
      _sum: {
        stock: true,
      },
    });
    const totalInventory = inventorySum._sum.stock ?? 0;

    // 3. Low stock count (1-10 units)
    const lowStockProducts = await prisma.inventory.count({
      where: {
        product: { sellerId: sId },
        stock: {
          gt: 0,
          lte: 10,
        },
      },
    });

    // 4. Total orders containing their products
    const totalOrders = await prisma.order.count({
      where: {
        items: {
          some: {
            product: { sellerId: sId },
          },
        },
      },
    });

    // 5. Pending orders containing their products
    const pendingOrders = await prisma.order.count({
      where: {
        status: OrderStatus.PENDING,
        items: {
          some: {
            product: { sellerId: sId },
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: {
        statistics: {
          totalProducts,
          activeProducts,
          totalInventory,
          lowStockProducts,
          totalOrders,
          pendingOrders,
        },
      },
    });
  } catch (error: any) {
    console.error('Get Seller Dashboard Stats Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve seller analytics' });
  }
};
