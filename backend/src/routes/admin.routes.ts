import { Router } from 'express';
import { 
  getAdminDashboard, 
  getUsers, 
  updateUserStatus, 
  getSellers, 
  getSellerById, 
  getSellerProducts, 
  getSellerOrders, 
  updateSellerStatus, 
  getAdminProducts, 
  updateProductStatus, 
  getAdminOrders, 
  getAdminOrderById, 
  getAdminInventory,
  getAdminSellerApplications,
  getAdminSellerApplicationById,
  approveSellerApplication,
  rejectSellerApplication,
  adminCreateSeller,
  removeSeller
} from '../controllers/admin.controller';
import { getSellerDashboard, getSellerAnalytics } from '../controllers/seller.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// ==========================================
// Admin Dashboard
// ==========================================
router.get('/admin/dashboard', authenticate, authorize(Role.ADMIN), getAdminDashboard);

// ==========================================
// Admin User Management
// ==========================================
router.get('/admin/users', authenticate, authorize(Role.ADMIN), getUsers);
router.patch('/admin/users/:id/status', authenticate, authorize(Role.ADMIN), updateUserStatus);

// ==========================================
// Admin Seller Management
// ==========================================
router.get('/admin/sellers', authenticate, authorize(Role.ADMIN), getSellers);
router.post('/admin/sellers', authenticate, authorize(Role.ADMIN), adminCreateSeller);
router.delete('/admin/sellers/:id', authenticate, authorize(Role.ADMIN), removeSeller);
router.get('/admin/sellers/:id', authenticate, authorize(Role.ADMIN), getSellerById);
router.get('/admin/sellers/:id/products', authenticate, authorize(Role.ADMIN), getSellerProducts);
router.get('/admin/sellers/:id/orders', authenticate, authorize(Role.ADMIN), getSellerOrders);
router.patch('/admin/sellers/:id/status', authenticate, authorize(Role.ADMIN), updateSellerStatus);

// ==========================================
// Admin Seller Onboarding Management
// ==========================================
router.get('/admin/seller-applications', authenticate, authorize(Role.ADMIN), getAdminSellerApplications);
router.get('/admin/seller-applications/:id', authenticate, authorize(Role.ADMIN), getAdminSellerApplicationById);
router.put('/admin/seller-applications/:id/approve', authenticate, authorize(Role.ADMIN), approveSellerApplication);
router.put('/admin/seller-applications/:id/reject', authenticate, authorize(Role.ADMIN), rejectSellerApplication);

// ==========================================
// Admin Product Management
// ==========================================
router.get('/admin/products', authenticate, authorize(Role.ADMIN), getAdminProducts);
router.patch('/admin/products/:id/status', authenticate, authorize(Role.ADMIN), updateProductStatus);

// ==========================================
// Admin Order Management
// ==========================================
router.get('/admin/orders', authenticate, authorize(Role.ADMIN), getAdminOrders);
router.get('/admin/orders/:id', authenticate, authorize(Role.ADMIN), getAdminOrderById);

// ==========================================
// Admin Inventory Management
// ==========================================
router.get('/admin/inventory', authenticate, authorize(Role.ADMIN), getAdminInventory);

// ==========================================
// Seller Dashboard & Analytics
// ==========================================
router.get('/seller/dashboard', authenticate, authorize(Role.SELLER), getSellerDashboard);
router.get('/seller/analytics', authenticate, authorize(Role.SELLER), getSellerAnalytics);

export default router;
