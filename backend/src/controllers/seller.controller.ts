import { Request, Response } from 'express';
import prisma from '../config/db';
import { OrderStatus, ProductStatus, Role, VerificationStatus } from '@prisma/client';
import fs from 'fs';
import path from 'path';

// Helper to save base64 image
const saveBase64Image = (base64String: string): string => {
  const matches = base64String.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error('Invalid base64 image format');
  }

  const ext = matches[1];
  const data = matches[2];
  const buffer = Buffer.from(data, 'base64');

  // Ensure uploads directory exists
  const uploadDir = path.join(__dirname, '../../../uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filename = `product_${Date.now()}_${Math.round(Math.random() * 100000)}.${ext}`;
  const filepath = path.join(uploadDir, filename);
  fs.writeFileSync(filepath, buffer);

  return `/uploads/${filename}`;
};

// ==========================================
// Seller Dashboard Analytics
// ==========================================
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

    // 1. Total products & Active products (exclude inactive/deleted ones)
    const totalProducts = await prisma.product.count({
      where: { sellerId: sId, status: ProductStatus.ACTIVE },
    });
    const activeProducts = await prisma.product.count({
      where: { sellerId: sId, status: ProductStatus.ACTIVE, availability: true },
    });

    // 2. Total inventory units
    const inventorySum = await prisma.inventory.aggregate({
      where: {
        product: { sellerId: sId, status: ProductStatus.ACTIVE },
      },
      _sum: {
        stock: true,
      },
    });
    const totalInventory = inventorySum._sum.stock ?? 0;

    // 3. Low stock count (1-10 units)
    const lowStockProducts = await prisma.inventory.count({
      where: {
        product: { sellerId: sId, status: ProductStatus.ACTIVE },
        stock: {
          gt: 0,
          lte: 10,
        },
      },
    });

    // 4. Total customer orders containing their products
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

// ==========================================
// Seller Application Onboarding Flow
// ==========================================
export const applySeller = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const {
      businessName,
      phoneNumber,
      address,
      gstin,
      pan,
      description,
      businessType,
      street,
      city,
      district,
      state,
      postalCode,
    } = req.body;

    // Validation
    if (!businessName || !phoneNumber || !address || !street || !city || !district || !state || !postalCode) {
      res.status(400).json({ status: 'error', message: 'Required registration fields cannot be empty' });
      return;
    }

    if (!/^\d{10}$/.test(phoneNumber)) {
      res.status(400).json({ status: 'error', message: 'Mobile number must be exactly 10 digits' });
      return;
    }

    if (!/^\d{6}$/.test(postalCode)) {
      res.status(400).json({ status: 'error', message: 'PIN code must be exactly 6 digits' });
      return;
    }

    // Check if application exists
    const existing = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (existing && existing.verificationStatus === VerificationStatus.APPROVED) {
      res.status(400).json({ status: 'error', message: 'You are already an approved seller' });
      return;
    }

    let application;
    if (existing) {
      // Re-apply/Update
      application = await prisma.sellerProfile.update({
        where: { userId: req.user.id },
        data: {
          businessName,
          phoneNumber,
          address,
          gstin,
          pan,
          description,
          businessType,
          street,
          city,
          district,
          state,
          postalCode,
          verificationStatus: VerificationStatus.PENDING,
          rejectionReason: null,
        },
      });
    } else {
      // Create new application
      application = await prisma.sellerProfile.create({
        data: {
          userId: req.user.id,
          businessName,
          phoneNumber,
          address,
          gstin,
          pan,
          description,
          businessType,
          street,
          city,
          district,
          state,
          postalCode,
          verificationStatus: VerificationStatus.PENDING,
        },
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Seller application submitted successfully. Your application is waiting for admin approval.',
      data: { application },
    });
  } catch (err: any) {
    console.error('Apply Seller Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to submit seller application' });
  }
};

export const getSellerApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const application = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    res.status(200).json({
      status: 'success',
      data: { application },
    });
  } catch (err: any) {
    console.error('Get Seller Application Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller application status' });
  }
};

// ==========================================
// Seller Product Management Flow
// ==========================================
export const getSellerProducts = async (req: Request, res: Response): Promise<void> => {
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

    const products = await prisma.product.findMany({
      where: { sellerId: seller.id, status: ProductStatus.ACTIVE },
      include: {
        images: true,
        inventory: true,
        subcategory: { include: { category: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({
      status: 'success',
      data: { products },
    });
  } catch (err: any) {
    console.error('Get Seller Products Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller products' });
  }
};

export const getSellerProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const product = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
      include: { images: true, inventory: true },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { product },
    });
  } catch (err: any) {
    console.error('Get Seller Product By ID Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch product details' });
  }
};

export const createSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    const {
      name,
      brand,
      description,
      subcategoryId,
      price, // Original MRP
      discountPrice, // Selling Price
      unit,
      stock,
      image, // Base64 (legacy single image)
      images, // Array of { data: string; isPrimary: boolean } (new multi-image support)
    } = req.body;

    // Validations
    if (!name || !brand || !description || !subcategoryId || !price || !discountPrice || !unit || stock === undefined) {
      res.status(400).json({ status: 'error', message: 'Required fields cannot be empty' });
      return;
    }

    const mrpValue = parseFloat(price);
    const sellingPriceValue = parseFloat(discountPrice);
    const stockValue = parseInt(stock, 10);

    if (isNaN(mrpValue) || mrpValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Original MRP must be greater than 0' });
      return;
    }

    if (isNaN(sellingPriceValue) || sellingPriceValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Selling Price must be greater than 0' });
      return;
    }

    if (sellingPriceValue > mrpValue) {
      res.status(400).json({ status: 'error', message: 'Selling Price cannot be greater than Original MRP' });
      return;
    }

    if (isNaN(stockValue) || stockValue < 0) {
      res.status(400).json({ status: 'error', message: 'Stock quantity must be a positive number' });
      return;
    }

    // Process multiple images
    const savedImages: { imageUrl: string; isPrimary: boolean }[] = [];
    if (images && Array.isArray(images) && images.length > 0) {
      for (const imgObj of images) {
        if (imgObj.data) {
          try {
            const imageUrl = saveBase64Image(imgObj.data);
            savedImages.push({ imageUrl, isPrimary: !!imgObj.isPrimary });
          } catch (imgErr: any) {
            res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
            return;
          }
        }
      }
      // Ensure at least one image is primary
      if (savedImages.length > 0 && !savedImages.some(i => i.isPrimary)) {
        savedImages[0].isPrimary = true;
      }
    } else if (image) {
      // Fallback legacy support
      try {
        const imageUrl = saveBase64Image(image);
        savedImages.push({ imageUrl, isPrimary: true });
      } catch (imgErr: any) {
        res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
        return;
      }
    }

    // Transactional save
    const product = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          sellerId: seller.id,
          subcategoryId: parseInt(subcategoryId, 10),
          name,
          brand,
          description,
          price: mrpValue,
          discountPrice: sellingPriceValue,
          unit,
          status: ProductStatus.ACTIVE,
          availability: stockValue > 0,
        },
      });

      await tx.inventory.create({
        data: {
          productId: prod.id,
          stock: stockValue,
        },
      });

      if (savedImages.length > 0) {
        await tx.productImage.createMany({
          data: savedImages.map(i => ({
            productId: prod.id,
            imageUrl: i.imageUrl,
            isPrimary: i.isPrimary
          }))
        });
      }

      return prod;
    });

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: { product },
    });
  } catch (err: any) {
    console.error('Create Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create product' });
  }
};

export const updateSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    // Check ownership
    const existing = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    const {
      name,
      brand,
      description,
      subcategoryId,
      price,
      discountPrice,
      unit,
      stock,
      image, // base64 optional (legacy single image)
      images, // array of { id?: number; data?: string; imageUrl?: string; isPrimary: boolean } (new multi-image support)
    } = req.body;

    const mrpValue = price !== undefined ? parseFloat(price) : existing.price;
    const sellingPriceValue = discountPrice !== undefined ? parseFloat(discountPrice) : (existing.discountPrice ?? existing.price);
    const stockValue = stock !== undefined ? parseInt(stock, 10) : undefined;

    if (mrpValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Original MRP must be greater than 0' });
      return;
    }

    if (sellingPriceValue <= 0) {
      res.status(400).json({ status: 'error', message: 'Selling Price must be greater than 0' });
      return;
    }

    if (sellingPriceValue > mrpValue) {
      res.status(400).json({ status: 'error', message: 'Selling Price cannot be greater than Original MRP' });
      return;
    }

    // Process images
    const imagesToKeepOrAdd: { id?: number; imageUrl: string; isPrimary: boolean }[] = [];
    if (images && Array.isArray(images)) {
      for (const imgObj of images) {
        if (imgObj.data) {
          // New image upload base64
          try {
            const imageUrl = saveBase64Image(imgObj.data);
            imagesToKeepOrAdd.push({ imageUrl, isPrimary: !!imgObj.isPrimary });
          } catch (imgErr: any) {
            res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
            return;
          }
        } else if (imgObj.imageUrl) {
          // Existing image kept
          imagesToKeepOrAdd.push({ id: imgObj.id, imageUrl: imgObj.imageUrl, isPrimary: !!imgObj.isPrimary });
        }
      }
      // Ensure at least one is primary
      if (imagesToKeepOrAdd.length > 0 && !imagesToKeepOrAdd.some(i => i.isPrimary)) {
        imagesToKeepOrAdd[0].isPrimary = true;
      }
    } else if (image) {
      // Legacy single image update fallback
      try {
        const imageUrl = saveBase64Image(image);
        imagesToKeepOrAdd.push({ imageUrl, isPrimary: true });
      } catch (imgErr: any) {
        res.status(400).json({ status: 'error', message: imgErr.message || 'Failed to parse base64 image' });
        return;
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          name: name !== undefined ? name : existing.name,
          brand: brand !== undefined ? brand : existing.brand,
          description: description !== undefined ? description : existing.description,
          subcategoryId: subcategoryId !== undefined ? parseInt(subcategoryId, 10) : existing.subcategoryId,
          price: mrpValue,
          discountPrice: sellingPriceValue,
          unit: unit !== undefined ? unit : existing.unit,
          availability: stockValue !== undefined ? stockValue > 0 : existing.availability,
        },
      });

      if (stockValue !== undefined) {
        await tx.inventory.update({
          where: { productId: id },
          data: { stock: stockValue },
        });
      }

      // Handle multi-image database updates
      if (images && Array.isArray(images)) {
        const keptIds = imagesToKeepOrAdd.filter(i => i.id).map(i => i.id!);
        // Delete removed ones
        await tx.productImage.deleteMany({
          where: {
            productId: id,
            id: { notIn: keptIds }
          }
        });

        // Insert new ones & update existing primary/secondary flags
        for (const img of imagesToKeepOrAdd) {
          if (img.id) {
            await tx.productImage.update({
              where: { id: img.id },
              data: { isPrimary: img.isPrimary }
            });
          } else {
            await tx.productImage.create({
              data: {
                productId: id,
                imageUrl: img.imageUrl,
                isPrimary: img.isPrimary
              }
            });
          }
        }
      } else if (image && imagesToKeepOrAdd.length > 0) {
        // Legacy fallback: wipe old images and insert single primary image
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.create({
          data: {
            productId: id,
            imageUrl: imagesToKeepOrAdd[0].imageUrl,
            isPrimary: true
          }
        });
      }

      return prod;
    });

    res.status(200).json({
      status: 'success',
      message: 'Product updated successfully',
      data: { product },
    });
  } catch (err: any) {
    console.error('Update Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update product' });
  }
};

export const deleteSellerProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller || seller.verificationStatus !== VerificationStatus.APPROVED) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not an approved seller' });
      return;
    }

    // Verify ownership
    const existing = await prisma.product.findFirst({
      where: { id, sellerId: seller.id, status: ProductStatus.ACTIVE },
    });

    if (!existing) {
      res.status(404).json({ status: 'error', message: 'Product not found or access denied' });
      return;
    }

    // Soft-delete so historic orders do not fail
    await prisma.product.update({
      where: { id },
      data: {
        status: ProductStatus.INACTIVE,
        availability: false,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Product deleted successfully',
    });
  } catch (err: any) {
    console.error('Delete Seller Product Error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to delete product' });
  }
};
