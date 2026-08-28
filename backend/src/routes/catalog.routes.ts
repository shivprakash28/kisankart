import { Router } from 'express';
import { 
  getCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory 
} from '../controllers/category.controller';
import { 
  getSubcategories, 
  createSubcategory, 
  updateSubcategory, 
  deleteSubcategory 
} from '../controllers/subcategory.controller';
import { 
  getProducts, 
  getProductById, 
  createProduct, 
  updateProduct, 
  deleteProduct 
} from '../controllers/product.controller';
import { 
  getInventory, 
  updateStock 
} from '../controllers/inventory.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { Role } from '@prisma/client';

const router = Router();

// ==========================================
// Category Routes
// ==========================================
router.get('/categories', getCategories);
router.post('/categories', authenticate, authorize(Role.ADMIN), createCategory);
router.put('/categories/:id', authenticate, authorize(Role.ADMIN), updateCategory);
router.delete('/categories/:id', authenticate, authorize(Role.ADMIN), deleteCategory);

// ==========================================
// Subcategory Routes
// ==========================================
router.get('/subcategories', getSubcategories);
router.post('/subcategories', authenticate, authorize(Role.ADMIN), createSubcategory);
router.put('/subcategories/:id', authenticate, authorize(Role.ADMIN), updateSubcategory);
router.delete('/subcategories/:id', authenticate, authorize(Role.ADMIN), deleteSubcategory);

// ==========================================
// Product Routes
// ==========================================
router.get('/products', getProducts);
router.get('/products/:id', getProductById);
router.post('/products', authenticate, authorize(Role.SELLER), createProduct);
router.put('/products/:id', authenticate, authorize(Role.SELLER, Role.ADMIN), updateProduct);
router.delete('/products/:id', authenticate, authorize(Role.SELLER, Role.ADMIN), deleteProduct);

// ==========================================
// Inventory Routes
// ==========================================
router.get('/inventory', authenticate, authorize(Role.SELLER, Role.ADMIN), getInventory);
router.put('/inventory/:id', authenticate, authorize(Role.SELLER, Role.ADMIN), updateStock);

export default router;
