import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('GET /api/health', () => {
  afterAll(async () => {
    // Disconnect Prisma Client to clean up the test runner connections
    await prisma.$disconnect();
  });

  it('should return 200 and report server & database health', async () => {
    const response = await request(app).get('/api/health');
    
    // Validate HTTP Status Code
    expect(response.status).toBe(200);
    
    // Validate JSON Structure
    expect(response.body).toHaveProperty('status', 'success');
    expect(response.body).toHaveProperty('message', 'KisanKart REST API is healthy');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('uptime');
    expect(response.body).toHaveProperty('services');
    expect(response.body.services).toEqual({
      database: 'connected',
      server: 'online',
    });
  });

  it('should handle unmapped routes with 404 error', async () => {
    const response = await request(app).get('/api/non-existent-route');
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('status', 'error');
    expect(response.body.message).toContain('Cannot GET');
  });
});
