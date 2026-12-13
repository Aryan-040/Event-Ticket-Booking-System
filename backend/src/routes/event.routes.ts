/**
 * Event Routes
 * 
 * Defines Express routes for event-related endpoints.
 * 
 * Routes:
 * - POST /api/events - Create a new event (Admin only)
 * - GET /api/events - List all upcoming events (Authenticated)
 * - GET /api/events/search - Search events with filters (Authenticated)
 * - PUT /api/events/:id - Update an event (Admin only)
 * - DELETE /api/events/:id - Delete an event (Admin only)
 * - POST /api/events/:id/add-seats - Add seats to an event (Admin only)
 * - POST /api/events/:id/book - Book tickets for an event (Authenticated)
 * 
 * Requirements covered:
 * - 4.1: Create event endpoint
 * - 4.4: Non-admin users cannot create events
 * - 5.1: List events endpoint
 * - 6.1: Search events endpoint
 * - 7.1: Update event endpoint
 * - 7.3: Non-admin users cannot update events
 * - 8.1: Delete event endpoint
 * - 8.2: Non-admin users cannot delete events
 * - 9.1: Book tickets endpoint
 * - 10.1: Add seats endpoint
 * - 10.2: Non-admin users cannot add seats
 */

import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { bookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

/**
 * POST /api/events
 * 
 * Create a new event.
 * Requires admin authentication.
 * 
 * Requirements covered: 4.1, 4.4
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  eventController.create.bind(eventController)
);

/**
 * GET /api/events
 * 
 * List all upcoming events sorted by date ascending.
 * Requires authentication (any role).
 * 
 * Requirements covered: 5.1, 5.2, 5.3
 */
router.get(
  '/',
  authenticate,
  eventController.getAll.bind(eventController)
);

/**
 * GET /api/events/search
 * 
 * Search events with query parameters.
 * Requires authentication (any role).
 * 
 * Query params: name, venue, category, startDate, endDate, minPrice, maxPrice
 * 
 * Requirements covered: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
 */
router.get(
  '/search',
  authenticate,
  eventController.search.bind(eventController)
);

/**
 * PUT /api/events/:id
 * 
 * Update an existing event.
 * Requires admin authentication.
 * 
 * Requirements covered: 7.1, 7.3
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  eventController.update.bind(eventController)
);

/**
 * DELETE /api/events/:id
 * 
 * Delete an event.
 * Requires admin authentication.
 * 
 * Requirements covered: 8.1, 8.2
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  eventController.delete.bind(eventController)
);

/**
 * POST /api/events/:id/add-seats
 * 
 * Add seats to an existing event.
 * Requires admin authentication.
 * 
 * Requirements covered: 10.1, 10.2
 */
router.post(
  '/:id/add-seats',
  authenticate,
  requireAdmin,
  eventController.addSeats.bind(eventController)
);

/**
 * POST /api/events/:id/book
 * 
 * Book tickets for an event.
 * Requires authentication (any role).
 * 
 * Request body:
 * - tickets: number - Number of tickets to book (positive integer)
 * 
 * Requirements covered: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7
 */
router.post(
  '/:id/book',
  authenticate,
  bookingController.book.bind(bookingController)
);

export default router;
