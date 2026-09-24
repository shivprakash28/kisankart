import { Router } from 'express';
import {
  applySeller,
  getSellerApplication,
  getSellerProducts,
  getSellerProductById,
  createSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
  getSellerDashboard,
  getSellerAnalytics,
  getSellerProductStock,
  getSellerStore,
  updateSellerStore,
} from '../controllers/seller.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Seller Store profile
router.get('/seller/store', authenticate, authorize(Role.SELLER), getSellerStore);
router.put('/seller/store', authenticate, authorize(Role.SELLER), updateSellerStore);

// Seller analytics and dashboard
router.get('/seller/dashboard', authenticate, getSellerDashboard);
router.get('/seller/analytics', authenticate, getSellerAnalytics);

// Seller onboarding applications
router.post('/seller/apply', authenticate, applySeller);
router.get('/seller/application', authenticate, getSellerApplication);

// Seller product management
router.get('/seller/products', authenticate, getSellerProducts);
router.post('/seller/products', authenticate, createSellerProduct);
router.get('/seller/products/:id/stock', authenticate, getSellerProductStock);
router.get('/seller/products/:id', authenticate, getSellerProductById);
router.put('/seller/products/:id', authenticate, updateSellerProduct);
router.delete('/seller/products/:id', authenticate, deleteSellerProduct);

export default router;
