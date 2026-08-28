import { Request, Response } from 'express';
import prisma from '../config/db';
import { wishlistSchema } from '../validators/shopping.validator';

export const getWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    // Retrieve or auto-create wishlist for user
    let wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: true,
                inventory: { select: { stock: true } },
              },
            },
          },
        },
      },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: { userId: req.user.id },
        include: { items: true },
      }) as any;
    }

    res.status(200).json({ status: 'success', data: { wishlist } });
  } catch (error: any) {
    console.error('Get Wishlist Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve wishlist' });
  }
};

export const addToWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = wishlistSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { productId } = parsed.data;

    // Verify product exists
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      res.status(400).json({ status: 'error', message: 'Product does not exist' });
      return;
    }

    // Get or create wishlist
    let wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: { userId: req.user.id },
      });
    }

    // Check duplicate
    const existingItem = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
    });

    if (existingItem) {
      res.status(200).json({ status: 'success', message: 'Product already in wishlist' });
      return;
    }

    const item = await prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        productId,
      },
    });

    res.status(201).json({ status: 'success', message: 'Added to wishlist', data: { item } });
  } catch (error: any) {
    console.error('Add To Wishlist Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to add to wishlist' });
  }
};

export const removeFromWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    const productId = parseInt(req.params.productId);
    if (isNaN(productId)) {
      res.status(400).json({ status: 'error', message: 'Invalid product ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
    });

    if (!wishlist) {
      res.status(404).json({ status: 'error', message: 'Wishlist not found' });
      return;
    }

    await prisma.wishlistItem.delete({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
    });

    res.status(200).json({ status: 'success', message: 'Removed from wishlist' });
  } catch (error: any) {
    console.error('Remove From Wishlist Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to remove from wishlist' });
  }
};
