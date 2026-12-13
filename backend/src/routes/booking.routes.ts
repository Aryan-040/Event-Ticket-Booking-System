/**
 * Booking Routes
 * 
 * Defines Express routes for booking-related endpoints.
 * 
 * Routes:
 * - GET /api/bookings/me - Get current user's bookings (Authenticated)
 * - POST /api/bookings/:id/cancel - Cancel a booking (Authenticated)
 * 
 * Note: POST /api/events/:id/book is defined in event.routes.ts for logical grouping,
 * but is handled by BookingController.
 * 
 * Requirements covered:
 * - 11.1: Get user bookings endpoint
 * - 12.1: Cancel booking endpoint
 * - 19.1: Protected endpoints require authentication
 */

import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

/**
 * GET /api/bookings/me
 * 
 * Get current user's bookings with event details.
 * Requires authentication (any role).
 * 
 * Response includes bookings sorted by booking date descending (most recent first).
 * 
 * Requirements covered: 11.1, 11.2, 11.3
 */
router.get(
  '/me',
  authenticate,
  bookingController.getUserBookings.bind(bookingController)
);

/**
 * POST /api/bookings/:id/cancel
 * 
 * Cancel an existing booking.
 * Requires authentication (any role).
 * Only the booking owner can cancel.
 * 
 * Requirements covered: 12.1, 12.2, 12.3, 12.4, 12.5
 */
router.post(
  '/:id/cancel',
  authenticate,
  bookingController.cancel.bind(bookingController)
);

export default router;
