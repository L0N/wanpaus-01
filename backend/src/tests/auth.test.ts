import request from 'supertest';
import app from '../app';
import { Admin, Customer, OneTimeToken } from '../models';
import mongoose from 'mongoose';

describe('Authentication', () => {
  // Test admin login
  describe('Admin Login', () => {
    beforeEach(async () => {
      // Create a test admin
      await Admin.create({
        name: 'Test Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin'
      });
    });

    it('should login admin with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/admin/login')
        .send({
          email: 'admin@test.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.admin).toBeDefined();
      expect(response.body.data.admin.email).toBe('admin@test.com');
      expect(response.body.data.admin.role).toBe('admin');
      expect(response.headers['set-cookie']).toBeDefined();
    });

    it('should not login admin with invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/admin/login')
        .send({
          email: 'admin@test.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('fail');
    });
  });

  // Test customer login link
  describe('Customer Login Link', () => {
    beforeEach(async () => {
      // Create a test customer
      await Customer.create({
        name: 'Test Customer',
        email: 'customer@test.com',
        phone: '123-456-7890'
      });
    });

    it('should generate a login link for a valid customer', async () => {
      const response = await request(app)
        .post('/api/auth/customer/request-login-link')
        .send({
          email: 'customer@test.com'
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.message).toBe('Login link sent successfully');

      // Check if token was created
      const customer = await Customer.findOne({ email: 'customer@test.com' });
      const token = await OneTimeToken.findOne({ customerId: customer?._id });
      expect(token).toBeDefined();
    });

    it('should not generate a login link for an invalid customer', async () => {
      const response = await request(app)
        .post('/api/auth/customer/request-login-link')
        .send({
          email: 'nonexistent@test.com'
        });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('fail');
    });
  });

  // Test protected routes
  describe('Protected Routes', () => {
    let adminCookie: string;
    let adminId: string;

    beforeEach(async () => {
      // Create a test admin
      const admin = await Admin.create({
        name: 'Test Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin'
      });
      adminId = admin._id.toString();

      // Login admin to get cookie
      const response = await request(app)
        .post('/api/auth/admin/login')
        .send({
          email: 'admin@test.com',
          password: 'password123'
        });

      adminCookie = response.headers['set-cookie'][0];
    });

    it('should allow access to protected route with valid session', async () => {
      const response = await request(app)
        .get('/api/auth/admin/me')
        .set('Cookie', adminCookie);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.admin.id).toBe(adminId);
    });

    it('should deny access to protected route without session', async () => {
      const response = await request(app).get('/api/auth/admin/me');

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('fail');
    });
  });
});

