import { Request, Response } from 'express';
import prisma from '../config/db';
import { PaymentStatus, OrderStatus } from '@prisma/client';
import { verifyRazorpayPayment } from '../services/razorpay.service';

export const verifyPayment = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        status: 'error',
        message: 'Unauthorized: No active session',
      });
      return;
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      res.status(400).json({
        status: 'error',
        message: 'Missing Razorpay payment details',
      });
      return;
    }

    const isValid = verifyRazorpayPayment(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      res.status(400).json({
        status: 'error',
        message: 'Invalid Razorpay payment signature',
      });
      return;
    }

    const payment = await prisma.payment.findUnique({
      where: {
        razorpayOrderId: razorpay_order_id,
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      res.status(404).json({
        status: 'error',
        message: 'Payment record not found',
      });
      return;
    }

    if (payment.order.userId !== req.user.id) {
      res.status(403).json({
        status: 'error',
        message: 'Forbidden: You do not have access to this payment',
      });
      return;
    }

    const updatedPayment = await prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: PaymentStatus.PAID,
      },
    });

    await prisma.order.update({
      where: {
        id: payment.orderId,
      },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: OrderStatus.CONFIRMED,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Payment verified successfully',
      data: {
        payment: updatedPayment,
      },
    });
  } catch (error: any) {
    console.error('Payment Verification Error:', error);

    res.status(500).json({
      status: 'error',
      message: 'Failed to verify payment',
    });
  }
};