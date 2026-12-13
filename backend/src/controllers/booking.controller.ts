/**
 * BookingController
 * 
 * Handles HTTP request/response for booking-related endpoints.
 * Delegates business logic to BookingService.
 * 
 * Requirements covered:
 * - 9.1: Book tickets endpoint
 * - 11.1: Get user bookings endpoint
 * - 12.1: Cancel booking endpoint
 */

import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { bookingService } from '../services/booking.service';

/**
 * BookingController handles all booking-related HTTP endpoints.
 */
export class BookingController {
  /**
   * Book tickets for an event.
   * 
   * POST /api/events/:id/book (Authenticated)
   * 
   * Request params:
   * - id: string - Event UUID
   * 
   * Request body:
   * - tickets: number - Number of tickets to book (positive integer)
   * 
   * Response:
   * - 201: { data: Booking }
   * - 400: Validation error (invalid ticket count, insufficient seats, past event)
   * - 404: Event not found
   * - 401: Authentication required
   * 
   * Requirements covered: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7
   */
  async book(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = req.params.id as string;
      const { tickets } = req.body;
      const userId = req.user!.userId;

      const booking = await bookingService.createBooking(userId, eventId, tickets);
      res.status(201).json({ data: booking });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get current user's bookings.
   * 
   * GET /api/bookings/me (Authenticated)
   * 
   * Response:
   * - 200: { data: BookingWithEvent[] } - Array of user's bookings with event details
   * - 401: Authentication required
   * 
   * Requirements covered: 11.1, 11.2, 11.3
   */
  async getUserBookings(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const bookings = await bookingService.getUserBookings(userId);
      res.status(200).json({ data: bookings });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel a booking.
   * 
   * POST /api/bookings/:id/cancel (Authenticated)
   * 
   * Request params:
   * - id: string - Booking UUID
   * 
   * Response:
   * - 200: { data: Booking } - The cancelled booking
   * - 400: Validation error (already cancelled, event started)
   * - 403: Forbidden (not booking owner)
   * - 404: Booking not found
   * - 401: Authentication required
   * 
   * Requirements covered: 12.1, 12.2, 12.3, 12.4, 12.5
   */
  async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const bookingId = req.params.id as string;
      const userId = req.user!.userId;

      const booking = await bookingService.cancelBooking(bookingId, userId);
      res.status(200).json({ data: booking });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const bookingController = new BookingController();
