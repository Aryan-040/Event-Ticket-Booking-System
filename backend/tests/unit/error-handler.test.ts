/**
 * Unit Tests for Global Error Handler Middleware
 * 
 * These tests validate the global error handler middleware:
 * - Handles AppError instances correctly (uses statusCode and returns code/message)
 * - Handles unexpected errors (logs and returns 500)
 * - Returns proper JSON error response format: { error: { code, message } }
 * - Does not leak stack traces in production
 */

import express, { Request, Response, NextFunction } from 'express';
import request from 'supertest';
import { 
  AppError, 
  ValidationError, 
  AuthenticationError, 
  ForbiddenError, 
  NotFoundError, 
  ConflictError 
} from '../../src/middleware/errors';

// Create a test app with the error handler
function createTestApp(errorToThrow: Error) {
  const app = express();
  app.use(express.json());

  // Route that throws an error
  app.get('/error', (_req: Request, _res: Response, _next: NextFunction) => {
    throw errorToThrow;
  });

  // Route that uses next(error) pattern
  app.get('/async-error', (_req: Request, _res: Response, next: NextFunction) => {
    next(errorToThrow);
  });

  // Global error handler (same as in app.ts)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    // Handle known application errors
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
        },
      });
    }

    // Log unexpected errors
    console.error('Unexpected error:', err);

    // Return generic message in production, actual error in development
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: process.env.NODE_ENV === 'production'
          ? 'An unexpected error occurred'
          : err.message,
      },
    });
  });

  return app;
}

describe('Global Error Handler Middleware', () => {
  // Store original NODE_ENV
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    // Restore NODE_ENV after each test
    process.env.NODE_ENV = originalNodeEnv;
    jest.restoreAllMocks();
  });

  describe('AppError Handling', () => {
    it('should handle ValidationError with correct status and response format', async () => {
      const error = new ValidationError('Invalid email format');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid email format',
        },
      });
    });

    it('should handle AuthenticationError with correct status and response format', async () => {
      const error = new AuthenticationError('Invalid credentials');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toEqual({
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'Invalid credentials',
        },
      });
    });

    it('should handle AuthenticationError with default message', async () => {
      const error = new AuthenticationError();
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(401);

      expect(response.body).toEqual({
        error: {
          code: 'AUTHENTICATION_ERROR',
          message: 'Invalid credentials',
        },
      });
    });

    it('should handle ForbiddenError with correct status and response format', async () => {
      const error = new ForbiddenError('Admin access required');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(403);

      expect(response.body).toEqual({
        error: {
          code: 'FORBIDDEN_ERROR',
          message: 'Admin access required',
        },
      });
    });

    it('should handle ForbiddenError with default message', async () => {
      const error = new ForbiddenError();
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(403);

      expect(response.body).toEqual({
        error: {
          code: 'FORBIDDEN_ERROR',
          message: 'Access denied',
        },
      });
    });

    it('should handle NotFoundError with correct status and response format', async () => {
      const error = new NotFoundError('Event');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toEqual({
        error: {
          code: 'NOT_FOUND_ERROR',
          message: 'Event not found',
        },
      });
    });

    it('should handle ConflictError with correct status and response format', async () => {
      const error = new ConflictError('Email already registered');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(409);

      expect(response.body).toEqual({
        error: {
          code: 'CONFLICT_ERROR',
          message: 'Email already registered',
        },
      });
    });

    it('should handle custom AppError with any status code', async () => {
      const error = new AppError('Custom error message', 418, 'CUSTOM_ERROR');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(418);

      expect(response.body).toEqual({
        error: {
          code: 'CUSTOM_ERROR',
          message: 'Custom error message',
        },
      });
    });
  });

  describe('Unexpected Error Handling', () => {
    it('should return 500 for unexpected errors', async () => {
      const error = new Error('Database connection failed');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(500);

      expect(response.body.error.code).toBe('INTERNAL_ERROR');
    });

    it('should log unexpected errors to console', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const error = new Error('Unexpected database error');
      const app = createTestApp(error);

      await request(app).get('/error').expect(500);

      expect(consoleSpy).toHaveBeenCalledWith('Unexpected error:', error);
    });

    it('should not leak error message in production', async () => {
      process.env.NODE_ENV = 'production';
      const error = new Error('Sensitive database connection string exposed');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(500);

      expect(response.body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
      });
      // Should NOT contain the actual error message
      expect(response.body.error.message).not.toContain('Sensitive');
      expect(response.body.error.message).not.toContain('database');
    });

    it('should include error message in development', async () => {
      process.env.NODE_ENV = 'development';
      const error = new Error('Detailed error for debugging');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(500);

      expect(response.body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Detailed error for debugging',
        },
      });
    });

    it('should include error message in test environment', async () => {
      process.env.NODE_ENV = 'test';
      const error = new Error('Test environment error');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/error')
        .expect('Content-Type', /json/)
        .expect(500);

      expect(response.body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Test environment error',
        },
      });
    });
  });

  describe('Error Handling via next()', () => {
    it('should handle errors passed via next() function', async () => {
      const error = new ValidationError('Field is required');
      const app = createTestApp(error);

      const response = await request(app)
        .get('/async-error')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field is required',
        },
      });
    });
  });

  describe('Response Format', () => {
    it('should always return JSON content type', async () => {
      const error = new ValidationError('Test error');
      const app = createTestApp(error);

      await request(app)
        .get('/error')
        .expect('Content-Type', /application\/json/);
    });

    it('should have consistent error structure with code and message properties', async () => {
      const error = new NotFoundError('Resource');
      const app = createTestApp(error);

      const response = await request(app).get('/error');

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(Object.keys(response.body.error)).toEqual(['code', 'message']);
    });

    it('should not include stack trace in response', async () => {
      const error = new Error('Some error');
      error.stack = 'Error: Some error\n    at someFunction (file.ts:10:5)';
      const app = createTestApp(error);

      const response = await request(app).get('/error').expect(500);

      expect(response.body.error).not.toHaveProperty('stack');
      expect(JSON.stringify(response.body)).not.toContain('someFunction');
      expect(JSON.stringify(response.body)).not.toContain('file.ts');
    });
  });
});
