import { Request, Response } from 'express';
import prisma from '../config/db';
import bcrypt from 'bcryptjs';
import { userStatusSchema, sellerStatusSchema, productStatusSchema } from '../validators/admin.validator';
import { Role, OrderStatus, ProductStatus, VerificationStatus } from '@prisma/client';

export const getAdminDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const totalUsers = await prisma.user.count();
    const totalFarmers = await prisma.farmerProfile.count();
    const totalSellers = await prisma.sellerProfile.count();
    const totalProducts = await prisma.product.count();
    const activeProducts = await prisma.product.count({ where: { status: ProductStatus.ACTIVE } });
    const totalCategories = await prisma.category.count();
    const totalOrders = await prisma.order.count();

    // Order status aggregations
    const pendingOrders = await prisma.order.count({ where: { status: OrderStatus.PENDING } });
    const confirmedOrders = await prisma.order.count({ where: { status: OrderStatus.CONFIRMED } });
    const processingOrders = await prisma.order.count({ where: { status: OrderStatus.PROCESSING } });
    const shippedOrders = await prisma.order.count({ where: { status: OrderStatus.SHIPPED } });
    const deliveredOrders = await prisma.order.count({ where: { status: OrderStatus.DELIVERED } });
    const cancelledOrders = await prisma.order.count({ where: { status: OrderStatus.CANCELLED } });

    // Inventory aggregations
    const inventorySum = await prisma.inventory.aggregate({
      _sum: {
        stock: true,
      },
    });
    const totalInventoryUnits = inventorySum._sum.stock ?? 0;

    const lowStockProducts = await prisma.inventory.count({
      where: {
        stock: {
          gt: 0,
          lte: 10,
        },
      },
    });

    const outOfStockProducts = await prisma.inventory.count({
      where: {
        stock: 0,
      },
    });

    res.status(200).json({
      status: 'success',
      data: {
        statistics: {
          totalUsers,
          totalFarmers,
          totalSellers,
          totalProducts,
          activeProducts,
          totalCategories,
          totalOrders,
          orderStats: {
            PENDING: pendingOrders,
            CONFIRMED: confirmedOrders,
            PROCESSING: processingOrders,
            SHIPPED: shippedOrders,
            DELIVERED: deliveredOrders,
            CANCELLED: cancelledOrders,
          },
          totalInventoryUnits,
          lowStockProducts,
          outOfStockProducts,
        },
      },
    });
  } catch (error: any) {
    console.error('Get Admin Dashboard Stats Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve platform analytics' });
  }
};

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, q } = req.query;

    const whereClause: any = {};

    if (role && Object.values(Role).includes(role as Role)) {
      whereClause.role = role as Role;
    }

    if (q && typeof q === 'string') {
      whereClause.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { farmerProfile: { name: { contains: q, mode: 'insensitive' } } },
        { sellerProfile: { businessName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        farmerProfile: {
          select: { name: true, phoneNumber: true },
        },
        sellerProfile: {
          select: { businessName: true, phoneNumber: true, verificationStatus: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { users } });
  } catch (error: any) {
    console.error('Get Users Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve users list' });
  }
};

export const updateUserStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid user ID' });
      return;
    }

    const parsed = userStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { isActive } = parsed.data;

    // Retrieve target user
    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      res.status(404).json({ status: 'error', message: 'User not found' });
      return;
    }

    // Safety check: Prevent deactivating the last remaining ADMIN account
    if (targetUser.role === Role.ADMIN && !isActive) {
      const activeAdminCount = await prisma.user.count({
        where: { role: Role.ADMIN, isActive: true },
      });

      if (activeAdminCount <= 1) {
        res.status(400).json({
          status: 'error',
          message: 'Safety Denied: Cannot deactivate the sole active Administrator account.',
        });
        return;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, role: true, isActive: true },
    });

    res.status(200).json({
      status: 'success',
      message: `User account has been ${isActive ? 'reactivated' : 'deactivated'} successfully.`,
      data: { user: updatedUser },
    });
  } catch (error: any) {
    console.error('Update User Status Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to adjust user status' });
  }
};

export const getSellers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q } = req.query;
    const whereClause: any = {};

    if (q && typeof q === 'string') {
      whereClause.OR = [
        { businessName: { contains: q, mode: 'insensitive' } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const sellers = await prisma.sellerProfile.findMany({
      where: whereClause,
      include: {
        user: {
          select: { email: true, isActive: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { sellers } });
  } catch (error: any) {
    console.error('Get Sellers Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve sellers list' });
  }
};

export const getSellerById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid seller profile ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, isActive: true } },
      },
    });

    if (!seller) {
      res.status(404).json({ status: 'error', message: 'Seller profile not found' });
      return;
    }

    res.status(200).json({ status: 'success', data: { seller } });
  } catch (error: any) {
    console.error('Get Seller Detail Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve seller details' });
  }
};

export const getSellerProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid seller profile ID' });
      return;
    }

    const products = await prisma.product.findMany({
      where: { sellerId: id },
      include: {
        images: true,
        inventory: true,
        subcategory: { include: { category: true } },
      },
    });

    res.status(200).json({ status: 'success', data: { products } });
  } catch (error: any) {
    console.error('Get Seller Products Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller products' });
  }
};

export const getSellerOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid seller profile ID' });
      return;
    }

    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: {
            product: { sellerId: id },
          },
        },
      },
      include: {
        items: {
          where: { product: { sellerId: id } },
          include: { product: true },
        },
        user: {
          select: {
            email: true,
            farmerProfile: { select: { name: true, phoneNumber: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { orders } });
  } catch (error: any) {
    console.error('Get Seller Orders Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller orders' });
  }
};

export const updateSellerStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid seller profile ID' });
      return;
    }

    const parsed = sellerStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { verificationStatus } = parsed.data;

    const seller = await prisma.sellerProfile.update({
      where: { id },
      data: { verificationStatus },
    });

    res.status(200).json({
      status: 'success',
      message: `Seller verification status has been updated to ${verificationStatus}.`,
      data: { seller },
    });
  } catch (error: any) {
    console.error('Update Seller Status Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update seller verification status' });
  }
};

export const getAdminProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, categoryId, sellerId, status, availability } = req.query;
    const whereClause: any = {};

    if (q && typeof q === 'string') {
      whereClause.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (categoryId) {
      whereClause.subcategory = {
        categoryId: parseInt(categoryId as string),
      };
    }

    if (sellerId) {
      whereClause.sellerId = parseInt(sellerId as string);
    }

    if (status && Object.values(ProductStatus).includes(status as ProductStatus)) {
      whereClause.status = status as ProductStatus;
    }

    if (availability !== undefined) {
      whereClause.availability = availability === 'true';
    }

    const products = await prisma.product.findMany({
      where: whereClause,
      include: {
        inventory: true,
        seller: { select: { businessName: true } },
        subcategory: { include: { category: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { products } });
  } catch (error: any) {
    console.error('Get Admin Products Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch platform products catalog' });
  }
};

export const updateProductStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const parsed = productStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { status } = parsed.data;

    // If deactivated, we must set availability to false
    const availability = status === ProductStatus.ACTIVE;

    const product = await prisma.product.update({
      where: { id },
      data: {
        status,
        availability,
      },
    });

    res.status(200).json({
      status: 'success',
      message: `Product status has been updated to ${status}.`,
      data: { product },
    });
  } catch (error: any) {
    console.error('Update Product Status Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update product status' });
  }
};

export const getAdminOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, farmerId, sellerId } = req.query;
    const whereClause: any = {};

    if (status && Object.values(OrderStatus).includes(status as OrderStatus)) {
      whereClause.status = status as OrderStatus;
    }

    if (farmerId) {
      whereClause.userId = parseInt(farmerId as string);
    }

    if (sellerId) {
      whereClause.items = {
        some: {
          product: { sellerId: parseInt(sellerId as string) },
        },
      };
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        items: {
          include: {
            product: { include: { seller: { select: { businessName: true } } } },
          },
        },
        user: {
          select: {
            email: true,
            farmerProfile: { select: { name: true, phoneNumber: true } },
            addresses: true,
          },
        },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { orders } });
  } catch (error: any) {
    console.error('Get Admin Orders Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch platform orders log' });
  }
};

export const getAdminOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid order ID' });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { include: { seller: { select: { businessName: true, phoneNumber: true, address: true } } } },
          },
        },
        user: {
          select: {
            email: true,
            farmerProfile: { select: { name: true, phoneNumber: true } },
            addresses: true,
          },
        },
        payments: true,
      },
    });

    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }

    res.status(200).json({ status: 'success', data: { order } });
  } catch (error: any) {
    console.error('Get Admin Order By ID Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve order details' });
  }
};

export const getAdminInventory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sellerId, categoryId, availability, lowStock } = req.query;
    const whereClause: any = {};

    if (sellerId) {
      whereClause.product = {
        sellerId: parseInt(sellerId as string),
      };
    }

    if (categoryId) {
      whereClause.product = {
        ...whereClause.product,
        subcategory: {
          categoryId: parseInt(categoryId as string),
        },
      };
    }

    if (availability !== undefined) {
      whereClause.product = {
        ...whereClause.product,
        availability: availability === 'true',
      };
    }

    if (lowStock === 'true') {
      whereClause.stock = {
        gt: 0,
        lte: 10,
      };
    }

    const inventory = await prisma.inventory.findMany({
      where: whereClause,
      include: {
        product: {
          include: {
            seller: { select: { businessName: true } },
            subcategory: { include: { category: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { inventory } });
  } catch (error: any) {
    console.error('Get Admin Inventory Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve platform inventory logs' });
  }
};

export const getAdminSellerApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    const applications = await prisma.sellerProfile.findMany({
      include: {
        user: { select: { email: true, isActive: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json({ status: 'success', data: { applications } });
  } catch (error: any) {
    console.error('Get Admin Seller Applications Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve seller applications' });
  }
};

export const getAdminSellerApplicationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid application ID' });
      return;
    }
    const application = await prisma.sellerProfile.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, isActive: true } }
      }
    });
    if (!application) {
      res.status(404).json({ status: 'error', message: 'Application not found' });
      return;
    }
    res.status(200).json({ status: 'success', data: { application } });
  } catch (error: any) {
    console.error('Get Admin Seller Application By ID Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve application details' });
  }
};

export const approveSellerApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid application ID' });
      return;
    }
    
    const appRecord = await prisma.sellerProfile.findUnique({ where: { id } });
    if (!appRecord) {
      res.status(404).json({ status: 'error', message: 'Application not found' });
      return;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const profile = await tx.sellerProfile.update({
        where: { id },
        data: {
          verificationStatus: 'APPROVED',
          rejectionReason: null
        }
      });
      await tx.user.update({
        where: { id: profile.userId },
        data: { role: Role.SELLER }
      });
      return profile;
    });

    res.status(200).json({ status: 'success', message: 'Seller approved successfully', data: { application: updated } });
  } catch (error: any) {
    console.error('Approve Seller Application Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to approve seller application' });
  }
};

export const rejectSellerApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid application ID' });
      return;
    }
    const { rejectionReason } = req.body;
    if (!rejectionReason || !rejectionReason.trim()) {
      res.status(400).json({ status: 'error', message: 'Rejection reason is required' });
      return;
    }

    const updated = await prisma.sellerProfile.update({
      where: { id },
      data: {
        verificationStatus: 'REJECTED',
        rejectionReason
      }
    });

    res.status(200).json({ status: 'success', message: 'Seller rejected successfully', data: { application: updated } });
  } catch (error: any) {
    console.error('Reject Seller Application Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to reject seller application' });
  }
};

export const adminCreateSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      name, 
      email, 
      phoneNumber, 
      businessName, 
      businessType, 
      gstin, 
      pan,
      description,
      street,
      city,
      district,
      state,
      postalCode,
      address,
      password 
    } = req.body;

    if (!name || !email || !phoneNumber || !businessName || !city || !state || !postalCode || !address) {
      res.status(400).json({ status: 'error', message: 'All required fields must be supplied' });
      return;
    }

    if (phoneNumber.length !== 10) {
      res.status(400).json({ status: 'error', message: 'Mobile number must be exactly 10 digits' });
      return;
    }

    if (postalCode.length !== 6) {
      res.status(400).json({ status: 'error', message: 'PIN Code must be exactly 6 digits' });
      return;
    }

    // Check duplicate email
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ status: 'error', message: 'A user with this email already exists' });
      return;
    }

    const plainPassword = password || 'Kisan@123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);

    const newSeller = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role: Role.SELLER,
          isActive: true
        }
      });

      const profile = await tx.sellerProfile.create({
        data: {
          userId: user.id,
          businessName,
          phoneNumber,
          address,
          verificationStatus: VerificationStatus.APPROVED,
          description: description || null,
          businessType: businessType || 'Individual',
          street: street || null,
          city,
          district: district || null,
          state,
          postalCode,
          rejectionReason: null
        }
      });

      return { user, profile };
    });

    res.status(201).json({
      status: 'success',
      message: 'Seller created and approved successfully',
      data: {
        sellerId: newSeller.profile.id,
        email: newSeller.user.email,
        password: plainPassword
      }
    });

  } catch (err: any) {
    console.error('Admin create seller error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create seller' });
  }
};

export const removeSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const sellerId = parseInt(req.params.id, 10);
    if (isNaN(sellerId)) {
      res.status(400).json({ status: 'error', message: 'Invalid seller ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { id: sellerId },
      include: { user: true }
    });

    if (!seller) {
      res.status(404).json({ status: 'error', message: 'Seller not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      // 1. Deactivate User Account
      await tx.user.update({
        where: { id: seller.userId },
        data: { isActive: false }
      });

      // 2. Reject/Deactivate Seller Profile status
      await tx.sellerProfile.update({
        where: { id: sellerId },
        data: {
          verificationStatus: VerificationStatus.REJECTED,
          rejectionReason: 'Seller removed by administrator.'
        }
      });

      // 3. Mark all products as INACTIVE and availability to false
      await tx.product.updateMany({
        where: { sellerId },
        data: {
          status: ProductStatus.INACTIVE,
          availability: false
        }
      });
    });

    res.status(200).json({
      status: 'success',
      message: 'Seller removed successfully.'
    });
  } catch (error: any) {
    console.error('Remove Seller Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to remove seller due to server error' });
  }
};

