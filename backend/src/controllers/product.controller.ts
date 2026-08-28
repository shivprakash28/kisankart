import { Request, Response } from 'express';
import prisma from '../config/db';
import { productSchema, productUpdateSchema } from '../validators/catalog.validator';
import { Role } from '@prisma/client';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, categoryId, subcategoryId, minPrice, maxPrice, brand, sellerId, availability } = req.query;

    const where: any = {
      status: 'ACTIVE',
    };

    // Keyword Search
    if (q && typeof q === 'string') {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ];
    }

    // Category / Subcategory filters
    if (subcategoryId) {
      where.subcategoryId = parseInt(subcategoryId as string);
    } else if (categoryId) {
      where.subcategory = {
        categoryId: parseInt(categoryId as string),
      };
    }

    // Price filters
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice as string);
      if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
    }

    // Brand filter
    if (brand && typeof brand === 'string') {
      where.brand = { equals: brand, mode: 'insensitive' };
    }

    // Seller filter
    if (sellerId) {
      where.sellerId = parseInt(sellerId as string);
    }

    // Availability filter
    if (availability !== undefined) {
      where.availability = availability === 'true';
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        images: true,
        inventory: {
          select: { stock: true },
        },
        seller: {
          select: { businessName: true },
        },
        subcategory: {
          select: { name: true, category: { select: { name: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ status: 'success', data: { products } });
  } catch (error: any) {
    console.error('Get Products Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve products' });
  }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        inventory: true,
        seller: {
          select: { businessName: true, phoneNumber: true, address: true },
        },
        subcategory: {
          include: { category: true },
        },
        reviews: {
          include: {
            user: { select: { email: true, farmerProfile: { select: { name: true } } } },
          },
        },
      },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    res.status(200).json({ status: 'success', data: { product } });
  } catch (error: any) {
    console.error('Get Product Details Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve product details' });
  }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    // Lookup seller profile
    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    // Validate body
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { subcategoryId, name, description, brand, price, discountPrice, unit, stock, imageUrl, specifications } = parsed.data;

    // Verify subcategory exists
    const subcategoryExists = await prisma.subcategory.findUnique({ where: { id: subcategoryId } });
    if (!subcategoryExists) {
      res.status(400).json({ status: 'error', message: 'Invalid subcategory ID specified' });
      return;
    }

    // Transactional creation of Product + Image + Inventory
    const product = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          sellerId: seller.id,
          subcategoryId,
          name,
          description,
          brand,
          price,
          discountPrice,
          unit,
          specifications,
        },
      });

      // Create Inventory entry
      await tx.inventory.create({
        data: {
          productId: prod.id,
          stock,
        },
      });

      // Create Primary Product Image reference if supplied
      if (imageUrl) {
        await tx.productImage.create({
          data: {
            productId: prod.id,
            imageUrl,
            isPrimary: true,
          },
        });
      }

      return prod;
    });

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: { product },
    });
  } catch (error: any) {
    console.error('Create Product Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create product' });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    // Find the product
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    // Enforce Seller Isolation:
    // If not Admin, user must own the product they are attempting to update
    if (req.user.role !== Role.ADMIN) {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });

      if (!seller || product.sellerId !== seller.id) {
        res.status(403).json({
          status: 'error',
          message: 'Forbidden: You do not have permission to modify another seller\'s product',
        });
        return;
      }
    }

    // Validate body
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { subcategoryId, name, description, brand, price, discountPrice, unit, specifications } = parsed.data;

    const updated = await prisma.product.update({
      where: { id },
      data: {
        subcategoryId,
        name,
        description,
        brand,
        price,
        discountPrice,
        unit,
        specifications,
      },
    });

    res.status(200).json({ status: 'success', message: 'Product updated successfully', data: { product: updated } });
  } catch (error: any) {
    console.error('Update Product Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update product' });
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      res.status(404).json({ status: 'error', message: 'Product not found' });
      return;
    }

    // Enforce Seller Isolation
    if (req.user.role !== Role.ADMIN) {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });

      if (!seller || product.sellerId !== seller.id) {
        res.status(403).json({
          status: 'error',
          message: 'Forbidden: You do not have permission to delete another seller\'s product',
        });
        return;
      }
    }

    // Instead of dropping references, we deactivate it so that older order references don't break
    await prisma.product.update({
      where: { id },
      data: { status: 'INACTIVE', availability: false },
    });

    res.status(200).json({ status: 'success', message: 'Product deactivated successfully' });
  } catch (error: any) {
    console.error('Delete Product Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to deactivate product' });
  }
};
