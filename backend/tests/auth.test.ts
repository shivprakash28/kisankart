import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('Authentication & RBAC API Endpoint Tests', () => {
  const testFarmerEmail = 'test_farmer_new@kisankart.com';
  const testSellerEmail = 'test_seller_new@kisankart.com';
  const testPassword = 'SecurePassword123';

  // Seeded credentials from seed.ts
  const seededFarmer = { email: 'farmer@kisankart.com', password: 'KisanKart@123' };
  const seededSeller = { email: 'seller@kisankart.com', password: 'KisanKart@123' };
  const seededAdmin = { email: 'admin@kisankart.com', password: 'KisanKart@123' };

  beforeAll(async () => {
    // Delete any previous test users if they exist
    await prisma.farmerProfile.deleteMany({
      where: { user: { email: testFarmerEmail } },
    });
    await prisma.sellerProfile.deleteMany({
      where: { user: { email: testSellerEmail } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [testFarmerEmail, testSellerEmail] } },
    });
  });

  afterAll(async () => {
    // Clean up test users and close connection
    await prisma.farmerProfile.deleteMany({
      where: { user: { email: testFarmerEmail } },
    });
    await prisma.sellerProfile.deleteMany({
      where: { user: { email: testSellerEmail } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [testFarmerEmail, testSellerEmail] } },
    });
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should successfully initiate OTP registration for a FARMER user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: testFarmerEmail,
          password: testPassword,
          role: 'FARMER',
          name: 'New Farmer User',
          phoneNumber: '9000000001',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.email).toBe(testFarmerEmail);
      expect(response.body.data.devOtp).toBeDefined();

      // Complete registration via verify-otp
      const verifyRes = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          email: testFarmerEmail,
          code: response.body.data.devOtp,
        });
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.user.email).toBe(testFarmerEmail);
      expect(verifyRes.body.data.user.role).toBe('FARMER');
    });

    it('should successfully initiate OTP registration for a SELLER user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: testSellerEmail,
          password: testPassword,
          role: 'SELLER',
          businessName: 'New Agri Ventures',
          phoneNumber: '9000000002',
          address: '12, Agro Market Complex, Satara',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.email).toBe(testSellerEmail);
      expect(response.body.data.devOtp).toBeDefined();

      // Complete registration via verify-otp
      const verifyRes = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          email: testSellerEmail,
          code: response.body.data.devOtp,
        });
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.user.email).toBe(testSellerEmail);
      expect(verifyRes.body.data.user.role).toBe('SELLER');
    });

    it('should fail registration when registering as ADMIN publicly', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'admin_malicious@kisankart.com',
          password: testPassword,
          role: 'ADMIN',
          name: 'Malicious Admin',
          phoneNumber: '9000000003',
        });

      expect(response.status).toBe(400); // Validation fails because 'ADMIN' is excluded in the enum validator
      expect(response.body.status).toBe('error');
    });

    it('should reject registration if email is duplicate', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: testFarmerEmail, // already registered
          password: testPassword,
          role: 'FARMER',
          name: 'Another Farmer',
          phoneNumber: '9000000004',
        });

      expect(response.status).toBe(409);
      expect(response.body.message).toContain('already exists');
    });

    it('should reject farmer registration if name is missing', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'failed_farmer@kisankart.com',
          password: testPassword,
          role: 'FARMER',
          phoneNumber: '9000000005',
        });

      expect(response.status).toBe(400);
      expect(response.body.errors.name).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('should successfully login and return JWT for seeded FARMER', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: seededFarmer.email,
          password: seededFarmer.password,
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.user.role).toBe('FARMER');
    });

    it('should reject login for invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: seededFarmer.email,
          password: 'WrongPassword',
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should reject login for non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'ghost_farmer@kisankart.com',
          password: testPassword,
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should retrieve profile with valid JWT token', async () => {
      // 1. Login to get token
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: seededFarmer.email,
          password: seededFarmer.password,
        });
      const token = loginRes.body.data.token;

      // 2. Fetch profile
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe(seededFarmer.email);
      expect(meRes.body.data.user.farmerProfile).toBeDefined();
    });

    it('should reject profile request with missing or invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer invalid_token_here`);

      expect(response.status).toBe(401);
    });
  });

  describe('RBAC Route Isolation Protection', () => {
    let farmerToken: string;
    let sellerToken: string;
    let adminToken: string;

    beforeAll(async () => {
      // Fetch tokens for all three roles
      const fRes = await request(app).post('/api/auth/login').send(seededFarmer);
      farmerToken = fRes.body.data.token;

      const sRes = await request(app).post('/api/auth/login').send(seededSeller);
      sellerToken = sRes.body.data.token;

      const aRes = await request(app).post('/api/auth/login').send(seededAdmin);
      adminToken = aRes.body.data.token;
    });

    it('should allow FARMER to access farmer routes but deny seller/admin routes', async () => {
      // Access Farmer Dashboard -> 200 OK
      const farmRes = await request(app)
        .get('/api/farmer/dashboard')
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(farmRes.status).toBe(200);

      // Access Seller Dashboard -> 403 Forbidden
      const sellRes = await request(app)
        .get('/api/seller/dashboard')
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(sellRes.status).toBe(403);

      // Access Admin Dashboard -> 403 Forbidden
      const adminRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${farmerToken}`);
      expect(adminRes.status).toBe(403);
    });

    it('should allow SELLER to access seller routes but deny farmer/admin routes', async () => {
      const farmRes = await request(app)
        .get('/api/farmer/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(farmRes.status).toBe(403);

      const sellRes = await request(app)
        .get('/api/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(sellRes.status).toBe(200);

      const adminRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(adminRes.status).toBe(403);
    });

    it('should allow ADMIN to access admin routes but deny farmer/seller routes', async () => {
      const farmRes = await request(app)
        .get('/api/farmer/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(farmRes.status).toBe(403);

      const sellRes = await request(app)
        .get('/api/seller/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(sellRes.status).toBe(403);

      const adminRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);
    });
  });

  describe('POST /api/auth/forgot-password & /api/auth/reset-password', () => {
    let devResetCode: string;
    const newTestPassword = 'BrandNewPassword@456';

    it('should generate a reset code for an existing user', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: seededFarmer.email });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.devCode).toBeDefined();
      expect(response.body.data.devCode).toMatch(/^[0-9]{6}$/);
      devResetCode = response.body.data.devCode;
    });

    it('should return 200 without exposing user existence for non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent_user_9999@kisankart.com' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toBeUndefined();
    });

    it('should reject reset with an invalid reset code', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          email: seededFarmer.email,
          token: '999999', // Incorrect code
          newPassword: newTestPassword,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Invalid reset code');
    });

    it('should successfully reset password with valid reset code', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          email: seededFarmer.email,
          token: devResetCode,
          newPassword: newTestPassword,
        });

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('successfully reset');

      // Verify old password fails
      const oldLoginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: seededFarmer.email, password: seededFarmer.password });
      expect(oldLoginRes.status).toBe(401);

      // Verify new password succeeds
      const newLoginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: seededFarmer.email, password: newTestPassword });
      expect(newLoginRes.status).toBe(200);
      expect(newLoginRes.body.data.token).toBeDefined();
    });

    it('should not allow reusing the consumed reset code', async () => {
      const response = await request(app)
        .post('/api/auth/reset-password')
        .send({
          email: seededFarmer.email,
          token: devResetCode,
          newPassword: 'AnotherPassword@789',
        });

      expect(response.status).toBe(400);
    });

    it('should restore seeded user password back to default for test isolation', async () => {
      // Restore password back to KisanKart@123
      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: seededFarmer.email });
      
      const code = forgotRes.body.data?.devCode;
      expect(code).toBeDefined();

      const resetRes = await request(app)
        .post('/api/auth/reset-password')
        .send({
          email: seededFarmer.email,
          token: code,
          newPassword: seededFarmer.password,
        });
      expect(resetRes.status).toBe(200);
    });
  });
});
