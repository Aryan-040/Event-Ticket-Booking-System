/**
 * Custom Error Classes
 * 
 * These error classes provide structured error handling across the application.
 * Each error has a specific HTTP status code and error code for consistent API responses.
 * 
 * Requirements covered:
 * - 1.2: Clear error message indicating the email is already registered (ConflictError)
 * - 1.3: Validation error for invalid email format (ValidationError)
 * - 1.4: Validation error for password shorter than 8 characters (ValidationError)
 * - 2.2: Authentication error without revealing which field was incorrect (AuthenticationError)
 * - 4.2: Error message indicating event code is already in use (ConflictError)
 * - 9.2, 9.3: Validation errors for booking (ValidationError)
 */

/**
 * Base application error class
 * All custom errors extend this class
 */
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public code: string
  ) {
    super(message);
    this.name = this.constructor.name;
    
    // Maintains proper stack trace for where error was thrown (only in V8 engines)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Validation error for invalid input data
 * HTTP Status: 400 Bad Request
 */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

/**
 * Authentication error for failed login attempts
 * HTTP Status: 401 Unauthorized
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Invalid credentials') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

/**
 * Forbidden error for unauthorized access attempts
 * HTTP Status: 403 Forbidden
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403, 'FORBIDDEN_ERROR');
  }
}

/**
 * Not found error for missing resources
 * HTTP Status: 404 Not Found
 */
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND_ERROR');
  }
}

/**
 * Conflict error for duplicate resources
 * HTTP Status: 409 Conflict
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR');
  }
}

/**
 * Type guard to check if an error is an AppError instance
 * Useful for error handling middleware and type-safe error processing
 * 
 * @param error - The error to check
 * @returns True if the error is an AppError instance
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
