import { Router } from 'express';
import {
  applySeller,
  getSellerApplication,
  getSellerProducts,
  getSellerProductById,
  createSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
} from '../controllers/seller.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Seller onboarding applications
router.post('/seller/apply', authenticate, applySeller);
router.get('/seller/application', authenticate, getSellerApplication);

// Seller product management
router.get('/seller/products', authenticate, getSellerProducts);
router.post('/seller/products', authenticate, createSellerProduct);
router.get('/seller/products/:id', authenticate, getSellerProductById);
router.put('/seller/products/:id', authenticate, updateSellerProduct);
router.delete('/seller/products/:id', authenticate, deleteSellerProduct);

export default router;
