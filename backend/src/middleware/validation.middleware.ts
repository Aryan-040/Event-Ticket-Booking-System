/**
 * Input Validation Middleware
 * 
 * Provides validation middleware functions for different request types.
 * Uses express-validator for input validation.
 * 
 * Requirements covered:
 * - 4.3: Event validation - missing required fields
 * - 9.4: Booking validation - non-integer ticket count
 * - 10.4: Add seats validation - invalid seat count (zero, negative, non-integer)
 */

import { body, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

/**
 * Validation middleware for user registration requests
 * 
 * Validates:
 * - email: required, must be valid email format
 * - password: required, minimum 8 characters
 * - name: required, non-empty after trimming
 */
export const validateRegistration = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required'),
];

/**
 * Validation middleware for event creation/update requests
 * 
 * Validates:
 * - eventCode: required, non-empty
 * - name: required, non-empty
 * - venue: required, non-empty
 * - category: required, must be one of: concert, conference, sports, theatre
 * - dateTime: required, valid ISO date string
 * - ticketPrice: required, positive number
 * - seatsAvailable: required, positive integer
 */
export const validateEvent = [
  body('eventCode')
    .trim()
    .notEmpty()
    .withMessage('Event code is required'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Event name is required'),
  body('venue')
    .trim()
    .notEmpty()
    .withMessage('Venue is required'),
  body('category')
    .isIn(['concert', 'conference', 'sports', 'theatre'])
    .withMessage('Invalid category'),
  body('dateTime')
    .isISO8601()
    .withMessage('Valid date/time is required'),
  body('ticketPrice')
    .isFloat({ gt: 0 })
    .withMessage('Ticket price must be positive'),
  body('seatsAvailable')
    .isInt({ min: 1 })
    .withMessage('Seats must be a positive integer'),
];

/**
 * Validation middleware for booking requests
 * 
 * Validates:
 * - tickets: required, positive integer (>= 1)
 */
export const validateBooking = [
  body('tickets')
    .isInt({ min: 1 })
    .withMessage('Tickets must be at least 1'),
];

/**
 * Validation middleware for adding seats requests
 * 
 * Validates:
 * - seats: required, positive integer (>= 1)
 */
export const validateAddSeats = [
  body('seats')
    .isInt({ min: 1 })
    .withMessage('Seats must be a positive integer'),
];

/**
 * Handle validation errors
 * 
 * This middleware should be called after all validation middlewares.
 * It checks for validation errors and returns a 400 response if any exist.
 * 
 * Response format:
 * {
 *   error: {
 *     code: 'VALIDATION_ERROR',
 *     message: 'First error message'
 *   }
 * }
 */
export function handleValidationErrors(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorArray = errors.array();
    const firstError = errorArray[0];
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: firstError ? firstError.msg : 'Validation failed'
      }
    });
    return;
  }
  next();
}
