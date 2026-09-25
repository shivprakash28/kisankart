import { Request, Response } from 'express';
import prisma from '../config/db';
import { orderCreateSchema, orderStatusUpdateSchema } from '../validators/shopping.validator';
import { OrderStatus, PaymentStatus, Role } from '@prisma/client';
import { createRazorpayOrder } from '../services/razorpay.service';

export const createOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = orderCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { addressId, paymentMethod = 'RAZORPAY' } = parsed.data;
    const isCod = paymentMethod === 'COD' || paymentMethod === 'CASH_ON_DELIVERY';

    // 1. Get farmer's cart
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: {
            product: { include: { inventory: true } },
          },
        },
      },
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      res.status(400).json({ status: 'error', message: 'Your shopping cart is empty' });
      return;
    }

    // 2. Get delivery address
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId: req.user.id, isDeleted: false },
    });

    if (!address) {
      res.status(400).json({
        status: 'error',
        message: 'The selected delivery address is invalid or does not belong to your account.',
      });
      return;
    }

    // 3. Atomically place order inside a Prisma Transaction
    const cartTotalAmount = cart.items.reduce((total, item) => {
      const price = item.product.discountPrice ?? item.product.price;
      return total + price * item.quantity;
    }, 0);

    let razorpayOrder: { id: string } | null = null;
    if (!isCod) {
      razorpayOrder = await createRazorpayOrder(
        cartTotalAmount,
        `order_${req.user.id}_${Date.now()}`
      );
    }

    const codOrderId = `cod_${req.user.id}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const order = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const orderItemsData = [];

      // Validate stock levels and compute total amounts
      for (const item of cart.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { inventory: true },
        });

        if (!product || product.status !== 'ACTIVE') {
          throw new Error(`Product ${item.product.name} is no longer available.`);
        }

        const stock = product.inventory?.stock ?? 0;
        if (item.quantity > stock) {
          throw new Error(`Insufficient stock for ${product.name}. Available: ${stock}, Requested: ${item.quantity}.`);
        }

        const finalPrice = product.discountPrice ?? product.price;
        totalAmount += finalPrice * item.quantity;

        orderItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          priceAtPurchase: finalPrice,
        });
      }

      // Create Order
      const newOrder = await tx.order.create({
        data: {
          userId: req.user!.id,
          addressId: address.id,
          totalAmount,
          status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });

      await tx.payment.create({
        data: {
          orderId: newOrder.id,
          amount: totalAmount,
          razorpayOrderId: isCod ? codOrderId : razorpayOrder!.id,
          razorpayPaymentId: null,
          status: PaymentStatus.PENDING,
        },
      });

      // Reduce Inventory Stock Count and Toggle Availability
      for (const item of cart.items) {
        const inventory = await tx.inventory.findUnique({
          where: { productId: item.productId },
        });

        if (!inventory) {
          throw new Error(`Inventory record not found for product ID ${item.productId}`);
        }

        const newStock = inventory.stock - item.quantity;
        if (newStock < 0) {
          throw new Error(`Transaction failed: stock count for product ID ${item.productId} would drop below zero`);
        }

        await tx.inventory.update({
          where: { productId: item.productId },
          data: { stock: newStock },
        });

        // Set availability to false if stock drops to 0
        if (newStock === 0) {
          await tx.product.update({
            where: { id: item.productId },
            data: { availability: false },
          });
        }
      }

      // Clear the Cart
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return newOrder;
    });

    const payment = await prisma.payment.findFirst({
      where: { orderId: order.id },
    });

    res.status(201).json({
      status: 'success',
      message: isCod ? 'Order placed successfully with Cash on Delivery' : 'Order created successfully',
      data: {
        order: {
          ...order,
          paymentMethod: isCod ? 'Cash on Delivery' : 'Razorpay (UPI)',
        },
        payment,
        razorpayOrderId: isCod ? codOrderId : razorpayOrder?.id,
      },
    });
  } catch (error: any) {
    console.error('Order Creation Transaction Failure:', error);
    res.status(400).json({ status: 'error', message: error.message || 'Failed to place order' });
  }
};

export const getFarmerOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: {
        address: true,
        items: {
          include: {
            product: {
              include: { images: true, seller: { select: { businessName: true } } },
            },
          },
        },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedOrders = orders.map((order) => {
      const isCod = order.payments?.some((p) => p.razorpayOrderId?.startsWith('cod_'));
      return {
        ...order,
        paymentMethod: isCod ? 'Cash on Delivery' : 'Razorpay (UPI)',
      };
    });

    res.status(200).json({ status: 'success', data: { orders: formattedOrders } });
  } catch (error: any) {
    console.error('Get Farmer Orders Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch order history' });
  }
};

export const getFarmerOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid order ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        address: true,
        items: {
          include: {
            product: {
              include: { images: true, seller: { select: { businessName: true, phoneNumber: true, address: true } } },
            },
          },
        },
        payments: true,
      },
    });

    if (!order || order.userId !== req.user.id) {
      res.status(403).json({ status: 'error', message: 'Forbidden: You do not have access to this order' });
      return;
    }

    const isCod = order.payments?.some((p) => p.razorpayOrderId?.startsWith('cod_'));
    const formattedOrder = {
      ...order,
      paymentMethod: isCod ? 'Cash on Delivery' : 'Razorpay (UPI)',
    };

    res.status(200).json({ status: 'success', data: { order: formattedOrder } });
  } catch (error: any) {
    console.error('Get Farmer Order By ID Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve order details' });
  }
};

export const getSellerOrders = async (req: Request, res: Response): Promise<void> => {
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

    // Retrieve only orders that contain at least one item owned by this seller
    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: {
            product: { sellerId: seller.id },
          },
        },
      },
      include: {
        items: {
          where: {
            product: { sellerId: seller.id },
          },
          include: {
            product: true,
          },
        },
        user: {
          select: {
            email: true,
            farmerProfile: { select: { name: true, phoneNumber: true } },
            addresses: {
              where: { isDefault: true },
            },
          },
        },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedOrders = orders.map((order) => {
      const isCod = order.payments?.some((p) => p.razorpayOrderId?.startsWith('cod_'));
      return {
        ...order,
        paymentMethod: isCod ? 'Cash on Delivery' : 'Razorpay (UPI)',
      };
    });

    res.status(200).json({ status: 'success', data: { orders: formattedOrders } });
  } catch (error: any) {
    console.error('Get Seller Orders Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch seller orders' });
  }
};

export const getSellerOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid order ID' });
      return;
    }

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

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        address: true,
        items: {
          include: { product: true },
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

    // Verify Seller Isolation:
    // Does this order contain at least one item owned by this seller?
    const hasSellerItem = order.items.some((item) => item.product.sellerId === seller.id);
    if (!hasSellerItem) {
      res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not have permission to view this order',
      });
      return;
    }

    // Filter items to show only this seller's products
    order.items = order.items.filter((item) => item.product.sellerId === seller.id);

    const isCod = order.payments?.some((p) => p.razorpayOrderId?.startsWith('cod_'));
    const formattedOrder = {
      ...order,
      paymentMethod: isCod ? 'Cash on Delivery' : 'Razorpay (UPI)',
    };

    res.status(200).json({ status: 'success', data: { order: formattedOrder } });
  } catch (error: any) {
    console.error('Get Seller Order By ID Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to retrieve order details' });
  }
};

export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ status: 'error', message: 'Invalid order ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Unauthorized: No active session' });
      return;
    }

    const parsed = orderStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ status: 'error', message: 'Validation failed', errors: parsed.error.format() });
      return;
    }

    const { status } = parsed.data;

    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    if (!seller) {
      res.status(403).json({ status: 'error', message: 'Forbidden: User is not a registered seller' });
      return;
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
      },
    });

    if (!order) {
      res.status(404).json({ status: 'error', message: 'Order not found' });
      return;
    }

    // Verify Seller Isolation:
    // Does this order contain at least one item owned by this seller?
    const hasSellerItem = order.items.some((item) => item.product.sellerId === seller.id);
    if (!hasSellerItem) {
      res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not have permission to modify this order status',
      });
      return;
    }

    // Update overall Order Status
    const updateData: any = { status };
    if (status === OrderStatus.DELIVERED) {
      updateData.paymentStatus = PaymentStatus.PAID;
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: updateData,
    });

    // If order is confirmed or delivered, update payment status where applicable for the demo
    if (status === OrderStatus.DELIVERED) {
      await prisma.payment.updateMany({
        where: { orderId: id },
        data: { status: PaymentStatus.PAID },
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Order status updated successfully',
      data: { order: updatedOrder },
    });
  } catch (error: any) {
    console.error('Update Order Status Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update order status' });
  }
};
