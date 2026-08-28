import { Request, Response } from 'express';
import prisma from '../config/db';
import { cartItemSchema, cartItemUpdateSchema } from '../validators/shopping.validator';

export const getCart = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    let cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: true,
                inventory: true,
                seller: { select: { businessName: true } },
              },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user.id },
        include: { items: true },
      }) as any;
    }

    // Safely calculate totals on the server
    let subtotal = 0;
    let total = 0;

    if (cart && cart.items) {
      cart.items.forEach((item: any) => {
        const itemPrice = item.product.price;
        const finalPrice = item.product.discountPrice ?? item.product.price;
        subtotal += itemPrice * item.quantity;
        total += finalPrice * item.quantity;
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        cart,
        totals: {
          subtotal,
          discount: subtotal - total,
          deliveryCharge: 0, // Free delivery for MVP
          total,
        },
      },
    });
  } catch (error: any) {
    console.error('Get Cart Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve cart' });
  }
};

export const addToCart = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = cartItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { productId, quantity } = parsed.data;

    // Verify product exists and is available
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { inventory: true },
    });

    if (!product || product.status !== 'ACTIVE') {
      res.status(400).json({ status: 'error', message: 'Product does not exist or is inactive' });
      return;
    }

    if (!product.availability || !product.inventory) {
      res.status(400).json({ status: 'error', message: 'Product is currently unavailable' });
      return;
    }

    // Check inventory stock
    const stock = product.inventory.stock;
    if (quantity > stock) {
      res.status(400).json({
        status: 'error',
        message: `Insufficient stock. Only ${stock} units are available.`,
      });
      return;
    }

    // Get or create cart
    let cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.user.id },
      });
    }

    // Check if item already exists in cart
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity > stock) {
        res.status(400).json({
          status: 'error',
          message: `Cannot add more. Combined cart quantity (${newQuantity}) exceeds available stock (${stock}).`,
        });
        return;
      }

      const item = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });

      res.status(200).json({ status: 'success', message: 'Cart item quantity updated', data: { item } });
    } else {
      const item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
        },
      });

      res.status(201).json({ status: 'success', message: 'Added to cart', data: { item } });
    }
  } catch (error: any) {
    console.error('Add To Cart Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to add item to cart' });
  }
};

export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const itemId = parseInt(req.params.itemId);
    if (isNaN(itemId)) {
      res.status(400).json({ status: 'error', message: 'Invalid cart item ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = cartItemUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { quantity } = parsed.data;

    // Fetch the cart item
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: true,
        product: { include: { inventory: true } },
      },
    });

    if (!cartItem || cartItem.cart.userId !== req.user.id) {
      res.status(404).json({ status: 'error', message: 'Cart item not found in your cart' });
      return;
    }

    // Verify stock
    const stock = cartItem.product.inventory?.stock ?? 0;
    if (quantity > stock) {
      res.status(400).json({
        status: 'error',
        message: `Insufficient stock. Only ${stock} units are available.`,
      });
      return;
    }

    const item = await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    res.status(200).json({ status: 'success', message: 'Cart quantity updated successfully', data: { item } });
  } catch (error: any) {
    console.error('Update Cart Item Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update quantity' });
  }
};

export const removeFromCart = async (req: Request, res: Response): Promise<void> => {
  try {
    const itemId = parseInt(req.params.itemId);
    if (isNaN(itemId)) {
      res.status(400).json({ status: 'error', message: 'Invalid cart item ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!cartItem || cartItem.cart.userId !== req.user.id) {
      res.status(404).json({ status: 'error', message: 'Cart item not found' });
      return;
    }

    await prisma.cartItem.delete({ where: { id: itemId } });

    res.status(200).json({ status: 'success', message: 'Item removed from cart' });
  } catch (error: any) {
    console.error('Remove From Cart Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to remove item' });
  }
};

export const clearCart = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }

    res.status(200).json({ status: 'success', message: 'Cart cleared successfully' });
  } catch (error: any) {
    console.error('Clear Cart Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to clear cart' });
  }
};
