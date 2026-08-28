import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('Admin Management & Platform Dashboard API Tests (Phase 5)', () => {
  let adminToken: string;
  let sellerToken: string;
  let farmerToken: string;

  let farmerUserId: number;
  let sellerProfileId: number;
  let adminUserId: number;
  let testProductId: number;

  const seededAdmin = { email: 'admin@kisankart.com', password: 'KisanKart@123' };
  const seededSeller = { email: 'seller@kisankart.com', password: 'KisanKart@123' };
  const seededFarmer = { email: 'farmer@kisankart.com', password: 'KisanKart@123' };

  beforeAll(async () => {
    // 1. Fetch Tokens
    const aRes = await request(app).post('/api/auth/login').send(seededAdmin);
    adminToken = aRes.body.data.token;
    adminUserId = aRes.body.data.user.id;

    const sRes = await request(app).post('/api/auth/login').send(seededSeller);
    sellerToken = sRes.body.data.token;

    const fRes = await request(app).post('/api/auth/login').send(seededFarmer);
    farmerToken = fRes.body.data.token;
    farmerUserId = fRes.body.data.user.id;

    // Retrieve a product ID for deactivation test
    const product = await prisma.product.findFirst();
    testProductId = product!.id;

    // Retrieve a seller profile ID
    const seller = await prisma.sellerProfile.findFirst();
    sellerProfileId = seller!.id;
  });

  afterAll(async () => {
    // Ensure all test users are left in active status
    await prisma.user.updateMany({
      data: { isActive: true },
    });
    await prisma.$disconnect();
  });

  describe('Admin Dashboard Statistics', () => {
    it('should return 200 and return aggregated dashboard stats for ADMIN', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.statistics).toHaveProperty('totalUsers');
      expect(res.body.data.statistics).toHaveProperty('totalInventoryUnits');
      expect(res.body.data.statistics).toHaveProperty('lowStockProducts');
    });

    it('should block non-admin role (FARMER) from retrieving admin stats', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('Admin User & Status Management', () => {
    it('should list all users for ADMIN', async () => {
      const res = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.users)).toBe(true);
      expect(res.body.data.users[0]).not.toHaveProperty('password');
      expect(res.body.data.users[0]).not.toHaveProperty('passwordHash');
    });

    it('should filter users list by role', async () => {
      const res = await request(app)
        .get('/api/admin/users?role=SELLER')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const allSellers = res.body.data.users.every((u: any) => u.role === 'SELLER');
      expect(allSellers).toBe(true);
    });

    it('should allow ADMIN to deactivate a farmer user', async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${farmerUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.user.isActive).toBe(false);
    });

    it('should block deactivated farmer from logging in', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send(seededFarmer);

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('deactivated');
    });

    it('should allow ADMIN to reactivate a farmer user', async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${farmerUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true });

      expect(res.status).toBe(200);
      expect(res.body.data.user.isActive).toBe(true);
    });

    it('should block deactivating the sole active ADMIN account (Last Admin safety check)', async () => {
      const res = await request(app)
        .patch(`/api/admin/users/${adminUserId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('sole active Administrator');
    });
  });

  describe('Seller Account Verification', () => {
    it('should retrieve list of sellers', async () => {
      const res = await request(app)
        .get('/api/admin/sellers')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.sellers)).toBe(true);
    });

    it('should update seller verification status to APPROVED', async () => {
      const res = await request(app)
        .patch(`/api/admin/sellers/${sellerProfileId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ verificationStatus: 'APPROVED' });

      expect(res.status).toBe(200);
      expect(res.body.data.seller.verificationStatus).toBe('APPROVED');
    });
  });

  describe('Admin Product Moderation & Platform Queries', () => {
    it('should allow ADMIN to deactivate a product', async () => {
      const res = await request(app)
        .patch(`/api/admin/products/${testProductId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'INACTIVE' });

      expect(res.status).toBe(200);
      expect(res.body.data.product.status).toBe('INACTIVE');
      expect(res.body.data.product.availability).toBe(false);
    });

    it('should restore product status to ACTIVE', async () => {
      const res = await request(app)
        .patch(`/api/admin/products/${testProductId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'ACTIVE' });

      expect(res.status).toBe(200);
      expect(res.body.data.product.status).toBe('ACTIVE');
      expect(res.body.data.product.availability).toBe(true);
    });

    it('should list platfrom-wide orders', async () => {
      const res = await request(app)
        .get('/api/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.orders)).toBe(true);
    });

    it('should list platfrom-wide inventory logs', async () => {
      const res = await request(app)
        .get('/api/admin/inventory')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.inventory)).toBe(true);
    });
  });

  describe('Seller Portal private dashboard aggregates', () => {
    it('should allow SELLER to fetch their own stats', async () => {
      const res = await request(app)
        .get('/api/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.statistics).toHaveProperty('totalProducts');
      expect(res.body.data.statistics).toHaveProperty('totalInventory');
      expect(res.body.data.statistics).toHaveProperty('pendingOrders');
    });

    it('should block non-seller from fetching seller dashboard stats', async () => {
      const res = await request(app)
        .get('/api/seller/dashboard')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(403);
    });
  });
});
