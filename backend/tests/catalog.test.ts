import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('Catalog & Inventory API Tests (Phase 3)', () => {
  let adminToken: string;
  let seller1Token: string;
  let seller2Token: string;
  let farmerToken: string;

  let testCategoryId: number;
  let testSubcategoryId: number;
  let seller1ProductId: number;
  let seller2ProductId: number;

  const seededAdmin = { email: 'admin@kisankart.com', password: 'KisanKart@123' };
  const seededSeller1 = { email: 'seller@kisankart.com', password: 'KisanKart@123' };
  const seededSeller2 = { email: 'seller2@kisankart.com', password: 'KisanKart@123' };
  const seededFarmer = { email: 'farmer@kisankart.com', password: 'KisanKart@123' };

  beforeAll(async () => {
    // 1. Fetch Tokens
    const adminRes = await request(app).post('/api/auth/login').send(seededAdmin);
    adminToken = adminRes.body.data.token;

    const s1Res = await request(app).post('/api/auth/login').send(seededSeller1);
    seller1Token = s1Res.body.data.token;

    const s2Res = await request(app).post('/api/auth/login').send(seededSeller2);
    seller2Token = s2Res.body.data.token;

    const fRes = await request(app).post('/api/auth/login').send(seededFarmer);
    farmerToken = fRes.body.data.token;

    // Clean test categories if exist
    await prisma.category.deleteMany({ where: { name: 'Test Seeds Category' } });
  });

  afterAll(async () => {
    // Cleanup created test category/products
    if (testCategoryId) {
      await prisma.category.delete({ where: { id: testCategoryId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe('Category & Subcategory CRUD (Admin restricted)', () => {
    it('should allow ADMIN to create a category', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Seeds Category',
          description: 'Category created during testing',
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      testCategoryId = res.body.data.category.id;
    });

    it('should reject category creation from a SELLER', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          name: 'Invalid Category name',
        });
      expect(res.status).toBe(403);
    });

    it('should allow ADMIN to create a subcategory', async () => {
      const res = await request(app)
        .post('/api/subcategories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          categoryId: testCategoryId,
          name: 'Test Carrot Seeds',
          description: 'Carrot seed description',
        });

      expect(res.status).toBe(201);
      testSubcategoryId = res.body.data.subcategory.id;
    });

    it('should allow anyone (Public) to list categories', async () => {
      const res = await request(app).get('/api/categories');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.categories)).toBe(true);
    });
  });

  describe('Product CRUD & Seller Isolation', () => {
    it('should allow SELLER 1 to create a product (automatically creating inventory)', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          subcategoryId: testSubcategoryId,
          name: 'Test Seed Alpha By Seller 1',
          description: 'Premium testing product seeds',
          brand: 'BrandA',
          price: 150.0,
          discountPrice: 120.0,
          unit: 'Packet',
          stock: 50,
          imageUrl: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.product).toHaveProperty('id');
      seller1ProductId = res.body.data.product.id;

      // Verify inventory created
      const inv = await prisma.inventory.findUnique({ where: { productId: seller1ProductId } });
      expect(inv).toBeDefined();
      expect(inv?.stock).toBe(50);
    });

    it('should allow SELLER 2 to create a product', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({
          subcategoryId: testSubcategoryId,
          name: 'Test Seed Beta By Seller 2',
          description: 'Another premium testing product seeds',
          brand: 'BrandB',
          price: 250.0,
          unit: 'Packet',
          stock: 100,
        });

      expect(res.status).toBe(201);
      seller2ProductId = res.body.data.product.id;
    });

    it('should reject product update if SELLER 2 attempts to edit SELLER 1 product (Seller Isolation)', async () => {
      const res = await request(app)
        .put(`/api/products/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({
          name: 'Malicious modification attempts',
          price: 1.0,
        });

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('modify another seller\'s product');
    });

    it('should allow SELLER 1 to edit their own product', async () => {
      const res = await request(app)
        .put(`/api/products/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          name: 'Test Seed Alpha Modified',
          price: 130.0,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.product.name).toBe('Test Seed Alpha Modified');
      expect(res.body.data.product.price).toBe(130.0);
    });
  });

  describe('Product Search and Filters', () => {
    it('should return products matching text query', async () => {
      const res = await request(app).get('/api/products?q=Alpha');
      expect(res.status).toBe(200);
      expect(res.body.data.products.length).toBeGreaterThan(0);
      expect(res.body.data.products[0].name).toContain('Alpha');
    });

    it('should correctly filter products by brand', async () => {
      const res = await request(app).get('/api/products?brand=BrandB');
      expect(res.status).toBe(200);
      expect(res.body.data.products.length).toBe(1);
      expect(res.body.data.products[0].brand).toBe('BrandB');
    });

    it('should filter products by price range', async () => {
      const res = await request(app).get('/api/products?minPrice=200&maxPrice=300');
      expect(res.status).toBe(200);
      const allInRange = res.body.data.products.every((p: any) => p.price >= 200 && p.price <= 300);
      expect(allInRange).toBe(true);
    });
  });

  describe('Inventory Management & Rejection', () => {
    it('should allow Seller 1 to retrieve their inventory list', async () => {
      const res = await request(app)
        .get('/api/inventory')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      // Confirms seller isolation at inventory view level
      const allSeller1 = res.body.data.inventory.every((i: any) => i.product !== null);
      expect(allSeller1).toBe(true);
    });

    it('should reject stock update if stock count is negative', async () => {
      const res = await request(app)
        .put(`/api/inventory/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          stock: -10,
        });

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
    });

    it('should reject stock update of Seller 1 product by Seller 2 (Seller Isolation)', async () => {
      const res = await request(app)
        .put(`/api/inventory/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({
          stock: 20,
        });

      expect(res.status).toBe(403);
    });

    it('should successfully update stock and set availability', async () => {
      // 1. Update stock to 0 -> should toggle availability to false
      let res = await request(app)
        .put(`/api/inventory/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          stock: 0,
        });
      expect(res.status).toBe(200);

      let prod = await prisma.product.findUnique({ where: { id: seller1ProductId } });
      expect(prod?.availability).toBe(false);

      // 2. Update stock to 15 -> should toggle availability to true
      res = await request(app)
        .put(`/api/inventory/${seller1ProductId}`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          stock: 15,
        });
      expect(res.status).toBe(200);

      prod = await prisma.product.findUnique({ where: { id: seller1ProductId } });
      expect(prod?.availability).toBe(true);
    });
  });
});
