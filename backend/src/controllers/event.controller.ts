/**
 * EventController
 * 
 * Handles HTTP request/response for event-related endpoints.
 * Delegates business logic to EventService.
 * 
 * Requirements covered:
 * - 4.1: Create event endpoint
 * - 5.1: List events endpoint
 * - 6.1: Search events endpoint
 * - 7.1: Update event endpoint
 * - 8.1: Delete event endpoint
 * - 10.1: Add seats endpoint
 */

import { Request, Response, NextFunction } from 'express';
import { eventService } from '../services/event.service';
import { EventSearchCriteria, EventCategory } from '../models';

/**
 * EventController handles all event-related HTTP endpoints.
 */
export class EventController {
  /**
   * Create a new event.
   * 
   * POST /api/events (Admin only)
   * 
   * Request body:
   * - eventCode: string - Unique event identifier
   * - name: string - Event name
   * - venue: string - Event venue
   * - category: 'concert' | 'conference' | 'sports' | 'theatre'
   * - dateTime: string - ISO date string
   * - ticketPrice: number - Price per ticket (positive)
   * - seatsAvailable: number - Number of seats (positive integer)
   * 
   * Response:
   * - 201: { data: Event }
   * - 400: Validation error
   * - 409: Conflict error (event code already exists)
   * 
   * Requirements covered: 4.1
   */
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.create(req.body);
      res.status(201).json({ data: event });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List all upcoming events.
   * 
   * GET /api/events (Authenticated)
   * 
   * Response:
   * - 200: { data: Event[] } - Array of upcoming events sorted by date ascending
   * 
   * Requirements covered: 5.1, 5.2, 5.3
   */
  async getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await eventService.findAllUpcoming();
      res.status(200).json({ data: events });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search events with query parameters.
   * 
   * GET /api/events/search (Authenticated)
   * 
   * Query parameters:
   * - name: string - Filter by name (case-insensitive partial match)
   * - venue: string - Filter by venue
   * - category: 'concert' | 'conference' | 'sports' | 'theatre'
   * - startDate: string - Filter events on or after this date
   * - endDate: string - Filter events on or before this date
   * - minPrice: number - Filter events with price >= minPrice
   * - maxPrice: number - Filter events with price <= maxPrice
   * 
   * Response:
   * - 200: { data: Event[] } - Array of matching events
   * 
   * Requirements covered: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6
   */
  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Parse query parameters into search criteria
      const criteria: EventSearchCriteria = {};

      if (req.query.name) {
        criteria.name = req.query.name as string;
      }
      if (req.query.venue) {
        criteria.venue = req.query.venue as string;
      }
      if (req.query.category) {
        criteria.category = req.query.category as EventCategory;
      }
      if (req.query.startDate) {
        criteria.startDate = req.query.startDate as string;
      }
      if (req.query.endDate) {
        criteria.endDate = req.query.endDate as string;
      }
      if (req.query.minPrice) {
        criteria.minPrice = parseFloat(req.query.minPrice as string);
      }
      if (req.query.maxPrice) {
        criteria.maxPrice = parseFloat(req.query.maxPrice as string);
      }

      const events = await eventService.search(criteria);
      res.status(200).json({ data: events });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update an existing event.
   * 
   * PUT /api/events/:id (Admin only)
   * 
   * Request params:
   * - id: string - Event UUID
   * 
   * Request body (all optional):
   * - eventCode: string - Unique event identifier
   * - name: string - Event name
   * - venue: string - Event venue
   * - category: 'concert' | 'conference' | 'sports' | 'theatre'
   * - dateTime: string - ISO date string
   * - ticketPrice: number - Price per ticket (positive)
   * - seatsAvailable: number - Number of seats (positive integer)
   * 
   * Response:
   * - 200: { data: Event }
   * - 400: Validation error
   * - 404: Event not found
   * - 409: Conflict error (event code already exists)
   * 
   * Requirements covered: 7.1, 7.2, 7.4
   */
  async update(req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventService.update(req.params.id, req.body);
      res.status(200).json({ data: event });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete an event.
   * 
   * DELETE /api/events/:id (Admin only)
   * 
   * Request params:
   * - id: string - Event UUID
   * 
   * Response:
   * - 200: { message: string } - Success confirmation
   * - 404: Event not found
   * 
   * Requirements covered: 8.1, 8.3
   */
  async delete(req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventService.delete(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Add seats to an event.
   * 
   * POST /api/events/:id/add-seats (Admin only)
   * 
   * Request params:
   * - id: string - Event UUID
   * 
   * Request body:
   * - seats: number - Number of seats to add (positive integer)
   * 
   * Response:
   * - 200: { data: Event }
   * - 400: Validation error (invalid seat count)
   * - 404: Event not found
   * 
   * Requirements covered: 10.1, 10.3, 10.4
   */
  async addSeats(req: Request<{ id: string }>, res: Response, next: NextFunction): Promise<void> {
    try {
      const { seats } = req.body;
      const event = await eventService.addSeats(req.params.id, seats);
      res.status(200).json({ data: event });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const eventController = new EventController();
