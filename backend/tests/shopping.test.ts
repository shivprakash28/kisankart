import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('Shopping & Orders API Tests (Phase 4)', () => {
  let farmerToken: string;
  let seller1Token: string;
  let seller2Token: string;

  let seller1ProductId: number;
  let seller2ProductId: number;
  let orderId: number;
  let testAddressId: number;

  const seededFarmer = { email: 'farmer@kisankart.com', password: 'KisanKart@123' };
  const seededSeller1 = { email: 'seller@kisankart.com', password: 'KisanKart@123' };
  const seededSeller2 = { email: 'seller2@kisankart.com', password: 'KisanKart@123' };

  beforeAll(async () => {
    // 1. Fetch Tokens
    const fRes = await request(app).post('/api/auth/login').send(seededFarmer);
    farmerToken = fRes.body.data.token;

    const s1Res = await request(app).post('/api/auth/login').send(seededSeller1);
    seller1Token = s1Res.body.data.token;

    const s2Res = await request(app).post('/api/auth/login').send(seededSeller2);
    seller2Token = s2Res.body.data.token;

    // 2. Lookup some seeded products
    // We get a product belonging to Seller 1
    const p1 = await prisma.product.findFirst({
      where: { seller: { user: { email: 'seller@kisankart.com' } } },
      include: { inventory: true },
    });
    seller1ProductId = p1!.id;

    // We get a product belonging to Seller 2
    const p2 = await prisma.product.findFirst({
      where: { seller: { user: { email: 'seller2@kisankart.com' } } },
      include: { inventory: true },
    });
    seller2ProductId = p2!.id;

    // Set stock levels for consistent tests
    await prisma.inventory.update({ where: { productId: seller1ProductId }, data: { stock: 10 } });
    await prisma.inventory.update({ where: { productId: seller2ProductId }, data: { stock: 5 } });

    // Ensure farmer has at least one valid address
    const user = await prisma.user.findUnique({
      where: { email: seededFarmer.email },
    });
    let address = await prisma.address.findFirst({
      where: { userId: user!.id, isDeleted: false },
    });
    if (!address) {
      address = await prisma.address.create({
        data: {
          userId: user!.id,
          fullName: 'Test Farmer',
          mobileNumber: '9876543210',
          street: '123 Farmer St',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          isDefault: false,
          isDeleted: false,
        },
      });
    }
    testAddressId = address.id;

    // Clean cart and wishlist for farmer
    const cart = await prisma.cart.findUnique({ where: { userId: fRes.body.data.user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Farmer Wishlist APIs', () => {
    it('should add a product to the wishlist', async () => {
      const res = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller1ProductId });

      expect(res.status).toBe(201);
    });

    it('should not duplicate a product in the wishlist (idempotency)', async () => {
      const res = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller1ProductId });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('already in wishlist');
    });

    it('should list farmer wishlist items', async () => {
      const res = await request(app)
        .get('/api/wishlist')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.wishlist.items.length).toBe(1);
    });

    it('should remove a product from the wishlist', async () => {
      const res = await request(app)
        .delete(`/api/wishlist/${seller1ProductId}`)
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe('Farmer Cart & Stock Validations', () => {
    it('should add a product to the cart with valid stock', async () => {
      const res = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller1ProductId, quantity: 2 });

      expect(res.status).toBe(201);
      expect(res.body.data.item.quantity).toBe(2);
    });

    it('should reject cart addition if quantity exceeds stock', async () => {
      const res = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller1ProductId, quantity: 20 }); // Stock is 10

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Insufficient stock');
    });

    it('should reject cart addition of an unavailable/inactive product', async () => {
      // 1. Temporarily deactivate product 2
      await prisma.product.update({
        where: { id: seller2ProductId },
        data: { availability: false },
      });

      const res = await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller2ProductId, quantity: 1 });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('unavailable');

      // 2. Re-enable
      await prisma.product.update({
        where: { id: seller2ProductId },
        data: { availability: true },
      });
    });

    it('should calculate cart totals dynamically on backend', async () => {
      const res = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totals).toHaveProperty('total');
      expect(res.body.data.totals.total).toBeGreaterThan(0);
    });
  });

  describe('Order Creation & Transaction Verification', () => {
    it('should place an order, reduce stock, and clear cart', async () => {
      // 1. Check stock before order
      const stockBefore = (await prisma.inventory.findUnique({
        where: { productId: seller1ProductId },
      }))!.stock;

      // 2. Place order
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ addressId: testAddressId });

      expect(res.status).toBe(201);
      expect(res.body.data.order).toHaveProperty('id');
      orderId = res.body.data.order.id;

      // 3. Verify stock is reduced by 2
      const stockAfter = (await prisma.inventory.findUnique({
        where: { productId: seller1ProductId },
      }))!.stock;
      expect(stockAfter).toBe(stockBefore - 2);

      // 4. Verify cart is cleared
      const cartRes = await request(app)
        .get('/api/cart')
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(cartRes.body.data.cart.items.length).toBe(0);
    });

    it('should allow farmer to view their order history', async () => {
      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.orders.length).toBeGreaterThan(0);
    });

    it('should restrict order details access to the owner farmer', async () => {
      // Accessing own order
      let res = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(res.status).toBe(200);

      // Accessing as unauthorized user (e.g. Seller account)
      res = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${seller2Token}`);
      expect(res.status).toBe(403);
    });

    it('should place an order with Cash on Delivery (COD) without Razorpay', async () => {
      // 1. Add item to cart
      await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ productId: seller1ProductId, quantity: 1 });

      // 2. Place COD order
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${farmerToken}`)
        .send({ addressId: testAddressId, paymentMethod: 'COD' });

      expect(res.status).toBe(201);
      expect(res.body.data.order).toHaveProperty('id');
      expect(res.body.data.order.status).toBe('CONFIRMED');
      expect(res.body.data.order.paymentStatus).toBe('PENDING');
      expect(res.body.data.order.paymentMethod).toBe('Cash on Delivery');
      expect(res.body.data.payment.razorpayOrderId).toMatch(/^cod_/);

      // 3. Verify getFarmerOrderById includes paymentMethod
      const orderDetailsRes = await request(app)
        .get(`/api/orders/${res.body.data.order.id}`)
        .set('Authorization', `Bearer ${farmerToken}`);

      expect(orderDetailsRes.status).toBe(200);
      expect(orderDetailsRes.body.data.order.paymentMethod).toBe('Cash on Delivery');
      expect(orderDetailsRes.body.data.order.status).toBe('CONFIRMED');
    });
  });

  describe('Seller Order Management & Status isolation', () => {
    it('should allow Seller 1 to view orders containing their products', async () => {
      const res = await request(app)
        .get('/api/seller/orders')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.orders.length).toBeGreaterThan(0);
    });

    it('should prevent Seller 2 from viewing orders containing only Seller 1 products', async () => {
      const res = await request(app)
        .get(`/api/seller/orders/${orderId}`)
        .set('Authorization', `Bearer ${seller2Token}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toContain('permission to view');
    });

    it('should reject status update if Seller 2 attempts to change status of Seller 1 order', async () => {
      const res = await request(app)
        .patch(`/api/seller/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ status: 'CONFIRMED' });

      expect(res.status).toBe(403);
    });

    it('should allow Seller 1 to update order status to CONFIRMED', async () => {
      const res = await request(app)
        .patch(`/api/seller/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'CONFIRMED' });

      expect(res.status).toBe(200);
      expect(res.body.data.order.status).toBe('CONFIRMED');
    });
  });
});
