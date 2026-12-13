/**
 * Integration Tests for Auth API Endpoints
 * 
 * These tests validate the full HTTP request/response cycle for authentication endpoints.
 * They use supertest to make HTTP requests to the Express app.
 * 
 * Requirements covered:
 * - 1.1: Register new user and return success response (excluding password)
 * - 1.2: Reject duplicate email registration
 * - 1.3: Reject invalid email format
 * - 1.4: Reject password shorter than 8 characters
 * - 2.1: Return JWT token and user details on successful login
 * - 2.2: Reject invalid credentials without revealing which field was incorrect
 * - 3.1: Create admin user accounts
 * - 3.2: Reject non-admin admin registration attempts
 * - 3.3: Bootstrap admin registration when no admins exist
 */

import request from 'supertest';
import app from '../../src/app';
import { generateToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

// Mock the database query function
jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  getPool: jest.fn(),
}));

// Import the mocked query function
import { query } from '../../src/config/database';

const mockQuery = query as jest.Mock;

describe('Auth API Endpoints', () => {
  // Test data
  const validUserData = {
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User',
  };

  const mockUserRow = {
    id: 'user-123',
    email: 'test@example.com',
    password_hash: '$2b$10$hashedpassword',
    name: 'Test User',
    role: 'user',
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockAdminRow = {
    id: 'admin-123',
    email: 'admin@example.com',
    password_hash: '$2b$10$hashedpassword',
    name: 'Admin User',
    role: 'admin',
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    describe('Successful Registration', () => {
      it('should register a new user successfully (201)', async () => {
        // Mock: Check for existing user (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create user (return new user)
        mockQuery.mockResolvedValueOnce({ rows: [mockUserRow] });

        const response = await request(app)
          .post('/api/auth/register')
          .send(validUserData)
          .expect('Content-Type', /json/)
          .expect(201);

        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('id');
        expect(response.body.user).toHaveProperty('email', validUserData.email);
        expect(response.body.user).toHaveProperty('name', validUserData.name);
        expect(response.body.user).toHaveProperty('role', 'user');
      });

      it('should return user without passwordHash', async () => {
        // Mock: Check for existing user (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create user (return new user)
        mockQuery.mockResolvedValueOnce({ rows: [mockUserRow] });

        const response = await request(app)
          .post('/api/auth/register')
          .send(validUserData)
          .expect(201);

        expect(response.body.user).not.toHaveProperty('passwordHash');
        expect(response.body.user).not.toHaveProperty('password_hash');
        expect(response.body.user).not.toHaveProperty('password');
      });
    });

    describe('Validation Errors', () => {
      it('should reject invalid email format (400)', async () => {
        const invalidEmailData = {
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(invalidEmailData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('email');
      });

      it('should reject short password (400)', async () => {
        const shortPasswordData = {
          email: 'test@example.com',
          password: 'short',
          name: 'Test User',
        };

        const response = await request(app)
          .post('/api/auth/register')
          .send(shortPasswordData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('password');
      });
    });

    describe('Conflict Errors', () => {
      it('should reject duplicate email (409)', async () => {
        // Mock: Check for existing user (found)
        mockQuery.mockResolvedValueOnce({ rows: [mockUserRow] });

        const response = await request(app)
          .post('/api/auth/register')
          .send(validUserData)
          .expect('Content-Type', /json/)
          .expect(409);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'CONFLICT_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('email');
      });
    });
  });

  describe('POST /api/auth/login', () => {
    describe('Successful Login', () => {
      it('should login successfully with valid credentials (200)', async () => {
        // Create a real password hash for testing
        const plainPassword = 'password123';
        const hashedPassword = await hashPassword(plainPassword);
        
        const userWithValidHash = {
          ...mockUserRow,
          password_hash: hashedPassword,
        };

        // Mock: Find user by email
        mockQuery.mockResolvedValueOnce({ rows: [userWithValidHash] });

        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: plainPassword,
          })
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('token');
        expect(response.body).toHaveProperty('user');
      });

      it('should return JWT token and user', async () => {
        const plainPassword = 'password123';
        const hashedPassword = await hashPassword(plainPassword);
        
        const userWithValidHash = {
          ...mockUserRow,
          password_hash: hashedPassword,
        };

        // Mock: Find user by email
        mockQuery.mockResolvedValueOnce({ rows: [userWithValidHash] });

        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: plainPassword,
          })
          .expect(200);

        expect(response.body.token).toBeDefined();
        expect(typeof response.body.token).toBe('string');
        expect(response.body.token.split('.')).toHaveLength(3); // JWT format
        
        expect(response.body.user).toHaveProperty('id');
        expect(response.body.user).toHaveProperty('email');
        expect(response.body.user).toHaveProperty('name');
        expect(response.body.user).toHaveProperty('role');
        expect(response.body.user).not.toHaveProperty('passwordHash');
        expect(response.body.user).not.toHaveProperty('password');
      });
    });

    describe('Authentication Errors', () => {
      it('should reject invalid credentials (401)', async () => {
        const plainPassword = 'password123';
        const hashedPassword = await hashPassword(plainPassword);
        
        const userWithValidHash = {
          ...mockUserRow,
          password_hash: hashedPassword,
        };

        // Mock: Find user by email
        mockQuery.mockResolvedValueOnce({ rows: [userWithValidHash] });

        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@example.com',
            password: 'wrongpassword',
          })
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
        // Should not reveal which field was wrong
        expect(response.body.error.message.toLowerCase()).toContain('invalid');
        expect(response.body.error.message.toLowerCase()).not.toContain('password');
        expect(response.body.error.message.toLowerCase()).not.toContain('email not found');
      });

      it('should reject non-existent user (401)', async () => {
        // Mock: Find user by email (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .post('/api/auth/login')
          .send({
            email: 'nonexistent@example.com',
            password: 'password123',
          })
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
        // Should not reveal that the email doesn't exist
        expect(response.body.error.message.toLowerCase()).toContain('invalid');
        expect(response.body.error.message.toLowerCase()).not.toContain('not found');
        expect(response.body.error.message.toLowerCase()).not.toContain('does not exist');
      });
    });
  });

  describe('POST /api/auth/register-admin', () => {
    const validAdminData = {
      email: 'newadmin@example.com',
      password: 'adminpass123',
      name: 'New Admin',
    };

    describe('Bootstrap Admin Registration', () => {
      it('should allow bootstrap admin registration when no admins (201)', async () => {
        // Mock: Count admins (0)
        mockQuery.mockResolvedValueOnce({ rows: [{ count: '0' }] });
        // Mock: Check for existing user (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create admin user
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockAdminRow,
            email: validAdminData.email,
            name: validAdminData.name,
          }],
        });

        const response = await request(app)
          .post('/api/auth/register-admin')
          .send(validAdminData)
          .expect('Content-Type', /json/)
          .expect(201);

        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('role', 'admin');
        expect(response.body.user).toHaveProperty('email', validAdminData.email);
      });
    });

    describe('Admin Creating Admin', () => {
      it('should allow admin creating admin (201)', async () => {
        // Generate token for admin user
        const adminToken = generateToken({ userId: 'admin-123', role: 'admin' });

        // Mock: Count admins (1 exists)
        mockQuery.mockResolvedValueOnce({ rows: [{ count: '1' }] });
        // Mock: Find admin by ID (for middleware/service)
        mockQuery.mockResolvedValueOnce({ rows: [mockAdminRow] });
        // Mock: Check for existing user with new email (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create admin user
        mockQuery.mockResolvedValueOnce({
          rows: [{
            id: 'new-admin-456',
            email: validAdminData.email,
            password_hash: '$2b$10$hashedpassword',
            name: validAdminData.name,
            role: 'admin',
            created_at: new Date(),
            updated_at: new Date(),
          }],
        });

        const response = await request(app)
          .post('/api/auth/register-admin')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(validAdminData)
          .expect('Content-Type', /json/)
          .expect(201);

        expect(response.body).toHaveProperty('user');
        expect(response.body.user).toHaveProperty('role', 'admin');
      });
    });

    describe('Authorization Errors', () => {
      it('should reject non-admin creating admin when admins exist (403)', async () => {
        // Generate token for regular user
        const userToken = generateToken({ userId: 'user-123', role: 'user' });

        // Mock: Count admins (1 exists)
        mockQuery.mockResolvedValueOnce({ rows: [{ count: '1' }] });
        // Mock: Find user by ID (for getting requesting user)
        mockQuery.mockResolvedValueOnce({ rows: [mockUserRow] });

        const response = await request(app)
          .post('/api/auth/register-admin')
          .set('Authorization', `Bearer ${userToken}`)
          .send(validAdminData)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
      });
    });
  });
});
