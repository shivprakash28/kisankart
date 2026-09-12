import { Router } from 'express';
import { verifyPayment } from '../controllers/payment.controller';
import { 
  getWishlist, 
  addToWishlist, 
  removeFromWishlist 
} from '../controllers/wishlist.controller';
import { 
  getCart, 
  addToCart, 
  updateCartItem, 
  removeFromCart, 
  clearCart 
} from '../controllers/cart.controller';
import { 
  createOrder, 
  getFarmerOrders, 
  getFarmerOrderById, 
  getSellerOrders, 
  getSellerOrderById, 
  updateOrderStatus 
} from '../controllers/order.controller';
import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress
} from '../controllers/address.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// ==========================================
// Address Routes (Farmer only)
// ==========================================
router.get('/addresses', authenticate, authorize(Role.FARMER), getAddresses);
router.post('/addresses', authenticate, authorize(Role.FARMER), createAddress);
router.put('/addresses/:id', authenticate, authorize(Role.FARMER), updateAddress);
router.delete('/addresses/:id', authenticate, authorize(Role.FARMER), deleteAddress);

// ==========================================
// Wishlist Routes (Farmer only)
// ==========================================
router.get('/wishlist', authenticate, authorize(Role.FARMER), getWishlist);
router.post('/wishlist', authenticate, authorize(Role.FARMER), addToWishlist);
router.delete('/wishlist/:productId', authenticate, authorize(Role.FARMER), removeFromWishlist);

// ==========================================
// Cart Routes (Farmer only)
// ==========================================
router.get('/cart', authenticate, authorize(Role.FARMER), getCart);
router.post('/cart/items', authenticate, authorize(Role.FARMER), addToCart);
router.patch('/cart/items/:itemId', authenticate, authorize(Role.FARMER), updateCartItem);
router.delete('/cart/items/:itemId', authenticate, authorize(Role.FARMER), removeFromCart);
router.delete('/cart', authenticate, authorize(Role.FARMER), clearCart);

// ==========================================
// Order Routes (Farmer only)
// ==========================================
router.post('/orders', authenticate, authorize(Role.FARMER), createOrder);
router.post(
  '/payments/verify',
  authenticate,
  authorize(Role.FARMER),
  verifyPayment
);
router.get('/orders', authenticate, authorize(Role.FARMER), getFarmerOrders);
router.get('/orders/:id', authenticate, authorize(Role.FARMER), getFarmerOrderById);

// ==========================================
// Seller Order Routes (Seller only)
// ==========================================
router.get('/seller/orders', authenticate, authorize(Role.SELLER), getSellerOrders);
router.get('/seller/orders/:id', authenticate, authorize(Role.SELLER), getSellerOrderById);
router.patch('/seller/orders/:id/status', authenticate, authorize(Role.SELLER), updateOrderStatus);

export default router;
