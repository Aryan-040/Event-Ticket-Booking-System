/**
 * Unit tests for custom error classes
 * 
 * Tests verify that all error classes:
 * - Extend the proper base class
 * - Have correct HTTP status codes
 * - Have correct error codes
 * - Generate appropriate error messages
 * 
 * Requirements covered:
 * - 1.2, 1.3, 1.4: Validation and conflict errors for registration
 * - 2.2: Authentication error for login
 * - 4.2: Conflict error for event code
 * - 9.2, 9.3: Validation errors for booking
 */

import {
  AppError,
  ValidationError,
  AuthenticationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  isAppError
} from './errors';

describe('AppError', () => {
  it('should create an error with message, statusCode, and code', () => {
    const error = new AppError('Test error', 500, 'TEST_ERROR');
    
    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBe(500);
    expect(error.code).toBe('TEST_ERROR');
  });

  it('should be an instance of Error', () => {
    const error = new AppError('Test error', 500, 'TEST_ERROR');
    
    expect(error).toBeInstanceOf(Error);
  });

  it('should have the correct name property', () => {
    const error = new AppError('Test error', 500, 'TEST_ERROR');
    
    expect(error.name).toBe('AppError');
  });

  it('should have a stack trace', () => {
    const error = new AppError('Test error', 500, 'TEST_ERROR');
    
    expect(error.stack).toBeDefined();
  });
});

describe('ValidationError', () => {
  it('should create an error with status code 400', () => {
    const error = new ValidationError('Invalid input');
    
    expect(error.statusCode).toBe(400);
  });

  it('should have VALIDATION_ERROR code', () => {
    const error = new ValidationError('Invalid input');
    
    expect(error.code).toBe('VALIDATION_ERROR');
  });

  it('should use the provided message', () => {
    const message = 'Email format is invalid';
    const error = new ValidationError(message);
    
    expect(error.message).toBe(message);
  });

  it('should be an instance of AppError', () => {
    const error = new ValidationError('Invalid input');
    
    expect(error).toBeInstanceOf(AppError);
  });

  it('should have the correct name property', () => {
    const error = new ValidationError('Invalid input');
    
    expect(error.name).toBe('ValidationError');
  });
});

describe('AuthenticationError', () => {
  it('should create an error with status code 401', () => {
    const error = new AuthenticationError();
    
    expect(error.statusCode).toBe(401);
  });

  it('should have AUTHENTICATION_ERROR code', () => {
    const error = new AuthenticationError();
    
    expect(error.code).toBe('AUTHENTICATION_ERROR');
  });

  it('should use default message when none provided', () => {
    const error = new AuthenticationError();
    
    expect(error.message).toBe('Invalid credentials');
  });

  it('should use provided message when given', () => {
    const message = 'Session expired';
    const error = new AuthenticationError(message);
    
    expect(error.message).toBe(message);
  });

  it('should be an instance of AppError', () => {
    const error = new AuthenticationError();
    
    expect(error).toBeInstanceOf(AppError);
  });

  it('should have the correct name property', () => {
    const error = new AuthenticationError();
    
    expect(error.name).toBe('AuthenticationError');
  });
});

describe('ForbiddenError', () => {
  it('should create an error with status code 403', () => {
    const error = new ForbiddenError();
    
    expect(error.statusCode).toBe(403);
  });

  it('should have FORBIDDEN_ERROR code', () => {
    const error = new ForbiddenError();
    
    expect(error.code).toBe('FORBIDDEN_ERROR');
  });

  it('should use default message when none provided', () => {
    const error = new ForbiddenError();
    
    expect(error.message).toBe('Access denied');
  });

  it('should use provided message when given', () => {
    const message = 'Admin access required';
    const error = new ForbiddenError(message);
    
    expect(error.message).toBe(message);
  });

  it('should be an instance of AppError', () => {
    const error = new ForbiddenError();
    
    expect(error).toBeInstanceOf(AppError);
  });

  it('should have the correct name property', () => {
    const error = new ForbiddenError();
    
    expect(error.name).toBe('ForbiddenError');
  });
});

describe('NotFoundError', () => {
  it('should create an error with status code 404', () => {
    const error = new NotFoundError('User');
    
    expect(error.statusCode).toBe(404);
  });

  it('should have NOT_FOUND_ERROR code', () => {
    const error = new NotFoundError('User');
    
    expect(error.code).toBe('NOT_FOUND_ERROR');
  });

  it('should format message with resource name', () => {
    const error = new NotFoundError('Event');
    
    expect(error.message).toBe('Event not found');
  });

  it('should handle different resource names', () => {
    const userError = new NotFoundError('User');
    const bookingError = new NotFoundError('Booking');
    
    expect(userError.message).toBe('User not found');
    expect(bookingError.message).toBe('Booking not found');
  });

  it('should be an instance of AppError', () => {
    const error = new NotFoundError('Resource');
    
    expect(error).toBeInstanceOf(AppError);
  });

  it('should have the correct name property', () => {
    const error = new NotFoundError('Resource');
    
    expect(error.name).toBe('NotFoundError');
  });
});

describe('ConflictError', () => {
  it('should create an error with status code 409', () => {
    const error = new ConflictError('Email already exists');
    
    expect(error.statusCode).toBe(409);
  });

  it('should have CONFLICT_ERROR code', () => {
    const error = new ConflictError('Email already exists');
    
    expect(error.code).toBe('CONFLICT_ERROR');
  });

  it('should use the provided message', () => {
    const message = 'Event code already in use';
    const error = new ConflictError(message);
    
    expect(error.message).toBe(message);
  });

  it('should be an instance of AppError', () => {
    const error = new ConflictError('Conflict occurred');
    
    expect(error).toBeInstanceOf(AppError);
  });

  it('should have the correct name property', () => {
    const error = new ConflictError('Conflict');
    
    expect(error.name).toBe('ConflictError');
  });
});

describe('isAppError', () => {
  it('should return true for AppError instances', () => {
    const error = new AppError('Test', 500, 'TEST');
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return true for ValidationError instances', () => {
    const error = new ValidationError('Invalid');
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return true for AuthenticationError instances', () => {
    const error = new AuthenticationError();
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return true for ForbiddenError instances', () => {
    const error = new ForbiddenError();
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return true for NotFoundError instances', () => {
    const error = new NotFoundError('Resource');
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return true for ConflictError instances', () => {
    const error = new ConflictError('Conflict');
    
    expect(isAppError(error)).toBe(true);
  });

  it('should return false for standard Error instances', () => {
    const error = new Error('Standard error');
    
    expect(isAppError(error)).toBe(false);
  });

  it('should return false for null', () => {
    expect(isAppError(null)).toBe(false);
  });

  it('should return false for undefined', () => {
    expect(isAppError(undefined)).toBe(false);
  });

  it('should return false for plain objects', () => {
    const obj = { message: 'Error', statusCode: 500, code: 'ERROR' };
    
    expect(isAppError(obj)).toBe(false);
  });

  it('should return false for strings', () => {
    expect(isAppError('error message')).toBe(false);
  });

  it('should return false for numbers', () => {
    expect(isAppError(500)).toBe(false);
  });
});
