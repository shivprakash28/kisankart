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

    it('should allow SELLER to retrieve product sales analytics with default Last 7 Days', async () => {
      const res = await request(app)
        .get('/api/seller/analytics')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data).toHaveProperty('dateRange');
      expect(res.body.data).toHaveProperty('summary');
      expect(res.body.data.summary).toHaveProperty('totalRevenue');
      expect(res.body.data.summary).toHaveProperty('totalOrders');
      expect(res.body.data.summary).toHaveProperty('averageOrderValue');
      expect(res.body.data.summary).toHaveProperty('processingOrders');
      expect(res.body.data.summary).toHaveProperty('totalUnitsSold');
      expect(res.body.data.summary).toHaveProperty('totalProductsSold');
      expect(Array.isArray(res.body.data.productSales)).toBe(true);
      expect(Array.isArray(res.body.data.dailyTrend)).toBe(true);
    });

    it('should support preset periods: last30days, last3months, last6months, last1year', async () => {
      const res30 = await request(app)
        .get('/api/seller/analytics?period=last30days')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(res30.status).toBe(200);
      expect(res30.body.data.dateRange.period).toBe('last30days');

      const res1yr = await request(app)
        .get('/api/seller/analytics?period=last1year')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(res1yr.status).toBe(200);
      expect(res1yr.body.data.dateRange.period).toBe('last1year');
    });

    it('should support custom date range with start and end dates', async () => {
      const res = await request(app)
        .get('/api/seller/analytics?from=2026-09-01&to=2026-09-24')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.dateRange.period).toBe('custom');
      expect(Array.isArray(res.body.data.productSales)).toBe(true);
      if (res.body.data.productSales.length > 0) {
        const first = res.body.data.productSales[0];
        expect(first).toHaveProperty('productId');
        expect(first).toHaveProperty('productName');
        expect(first).toHaveProperty('unitsSold');
        expect(first).toHaveProperty('orderCount');
        expect(first).toHaveProperty('revenue');
        expect(first).toHaveProperty('avgPrice');
      }
    });

    it('should reject invalid custom date range (From Date after To Date)', async () => {
      const res = await request(app)
        .get('/api/seller/analytics?from=2026-09-25&to=2026-09-01')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('From Date cannot be after To Date');
    });

    it('should enforce strict seller isolation on analytics endpoint', async () => {
      // Seller 2
      const s2Login = await request(app)
        .post('/api/auth/login')
        .send({ email: 'seller2@kisankart.com', password: 'KisanKart@123' });
      const s2Token = s2Login.body.data.token;

      const res2 = await request(app)
        .get('/api/seller/analytics?period=last1year')
        .set('Authorization', `Bearer ${s2Token}`);

      expect(res2.status).toBe(200);
      // Ensure Seller 2 only sees their products, none from Seller 1
      res2.body.data.productSales.forEach((p: any) => {
        expect(p.productName).not.toContain('Pusa Ruby');
      });
    });

    it('should block unauthorized users from accessing seller analytics', async () => {
      const res = await request(app)
        .get('/api/seller/analytics')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow SELLER to fetch their store profile via GET /api/seller/store', async () => {
      const res = await request(app)
        .get('/api/seller/store')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.store).toBeDefined();
      expect(res.body.data.store.businessName).toBe('GreenEarth Organics');
      expect(res.body.data.store.email).toBe('seller@kisankart.com');
      expect(res.body.data.store.phoneNumber).toBe('9876543210');
      expect(res.body.data.store.verificationStatus).toBe('APPROVED');
      expect(res.body.data.store).toHaveProperty('address');
    });

    it('should allow SELLER to update store profile via PUT /api/seller/store', async () => {
      const updatePayload = {
        businessName: 'GreenEarth Organics Store',
        phoneNumber: '9876543211',
        address: '45, Market Yard, Hadapsar',
        street: 'Main Market Road',
        city: 'Pune',
        district: 'Pune',
        state: 'Maharashtra',
        postalCode: '411028',
        businessType: 'Retailer',
        description: 'Leading organic seeds and fertilizers supplier in Maharashtra.',
      };

      const res = await request(app)
        .put('/api/seller/store')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send(updatePayload);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(res.body.data.store.businessName).toBe('GreenEarth Organics Store');
      expect(res.body.data.store.phoneNumber).toBe('9876543211');
      expect(res.body.data.store.city).toBe('Pune');
      expect(res.body.data.store.postalCode).toBe('411028');
      expect(res.body.data.store.businessType).toBe('Retailer');
      expect(res.body.data.store.verificationStatus).toBe('APPROVED'); // verificationStatus remains untouched

      // Restore original name and details
      await request(app)
        .put('/api/seller/store')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          businessName: 'GreenEarth Organics',
          phoneNumber: '9876543210',
          address: '45, Market Yard, Pune, Maharashtra - 411037',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411037',
        });
    });

    it('should reject invalid phone number or invalid PIN code on store update', async () => {
      const invalidPhoneRes = await request(app)
        .put('/api/seller/store')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          businessName: 'Valid Name',
          phoneNumber: '12345', // invalid
          address: 'Valid Address',
        });
      expect(invalidPhoneRes.status).toBe(400);
      expect(invalidPhoneRes.body.message).toContain('Phone number must be exactly 10 digits');

      const invalidPinRes = await request(app)
        .put('/api/seller/store')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          businessName: 'Valid Name',
          phoneNumber: '9876543210',
          address: 'Valid Address',
          postalCode: '123', // invalid PIN
        });
      expect(invalidPinRes.status).toBe(400);
      expect(invalidPinRes.body.message).toContain('Postal PIN code must be exactly 6 digits');
    });

    it('should block non-seller (Farmer) from accessing store endpoints', async () => {
      const getRes = await request(app)
        .get('/api/seller/store')
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(getRes.status).toBe(403);

      const putRes = await request(app)
        .put('/api/seller/store')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ businessName: 'Hacked Store', phoneNumber: '9876543210', address: 'Any' });
      expect(putRes.status).toBe(403);
    });
  });

  describe('Seller Custom Subcategory & Order Product Details', () => {
    let createdCustomProdId: number;

    it('should allow SELLER to create a product with customSubcategory under Other category', async () => {
      const res = await request(app)
        .post('/api/seller/products')
        .set('Authorization', `Bearer ${sellerToken}`)
        .send({
          name: 'Garden Pruning Secateur',
          brand: 'Falcon Tools',
          description: 'High quality heavy duty garden pruning secateur',
          customSubcategory: 'Hand Tools',
          price: 999,
          discountPrice: 799,
          unit: 'Piece',
          stock: 35,
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.product).toHaveProperty('id');
      createdCustomProdId = res.body.data.product.id;
    });

    it('should persist custom subcategory and link it to Other category in seller products list', async () => {
      const res = await request(app)
        .get('/api/seller/products')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      const found = res.body.data.products.find((p: any) => p.id === createdCustomProdId);
      expect(found).toBeDefined();
      expect(found.name).toBe('Garden Pruning Secateur');
      expect(found.subcategory.name).toBe('Hand Tools');
      expect(found.subcategory.category.name).toBe('Other');
    });

    it('should verify seller orders API includes product name and quantity for Ordered Items display', async () => {
      const res = await request(app)
        .get('/api/seller/orders')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(Array.isArray(res.body.data.orders)).toBe(true);
      if (res.body.data.orders.length > 0) {
        const order = res.body.data.orders[0];
        expect(Array.isArray(order.items)).toBe(true);
        if (order.items.length > 0) {
          expect(order.items[0]).toHaveProperty('quantity');
          expect(order.items[0]).toHaveProperty('product');
          expect(order.items[0].product).toHaveProperty('name');
        }
      }
    });
  });
});


