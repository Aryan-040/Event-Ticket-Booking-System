/**
 * Event Service
 * 
 * This service handles business logic for event operations.
 * It validates input data and coordinates with the EventRepository.
 * 
 * Requirements covered:
 * - 4.1: Create new event with valid data
 * - 4.2: Reject duplicate event code
 * - 4.3: Reject missing required fields
 * - 4.5: Validate category is one of: concert, conference, sports, theatre
 * - 4.6: Validate ticket price is a positive number
 * - 4.7: Validate seats available is a positive whole number
 * 
 * Task: 4.9 (Tests) & 4.10 (Implementation)
 */

import { EventRepository } from '../repositories/event.repository';
import { ValidationError, ConflictError, NotFoundError as _NotFoundError } from '../middleware/errors';

// Re-export for use in tests and Task 4.14 implementation
export const NotFoundError = _NotFoundError;
import { 
  Event, 
  CreateEventDTO,
  UpdateEventDTO, 
  EventCategory,
  EventSearchCriteria
} from '../models';

/**
 * Valid event categories - matches the event_category PostgreSQL enum
 */
export const VALID_CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

/**
 * EventService handles business logic for event operations.
 */
export class EventService {
  constructor(private eventRepository: EventRepository) {}

  /**
   * Returns all upcoming events (future date/time), sorted by date ascending.
   * 
   * @returns Promise<Event[]> - Array of upcoming events
   * 
   * Requirements covered:
   * - 5.1: Return all events whose date/time is in the future
   * - 5.2: Return events sorted by date/time ascending (soonest first)
   * - 5.3: Include all event fields
   * 
   * Task: 4.11 (Tests) & 4.12 (Implementation)
   */
  async findAllUpcoming(): Promise<Event[]> {
    return this.eventRepository.findAllUpcoming();
  }

  /**
   * Searches events by multiple criteria.
   * All criteria are combined with AND logic.
   * Only returns upcoming events.
   * 
   * @param criteria - Search criteria (name, venue, category, date range, price range)
   * @returns Promise<Event[]> - Array of matching events
   * 
   * Requirements covered:
   * - 6.1: Return events whose name contains the search term (case-insensitive)
   * - 6.2: Return events at the specified venue
   * - 6.3: Return events in the specified category
   * - 6.4: Return events within that date range
   * - 6.5: Return events with ticket prices within that range
   * - 6.6: Return events matching all specified criteria (AND logic)
   * 
   * Task: 4.11 (Tests) & 4.12 (Implementation)
   */
  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    return this.eventRepository.search(criteria);
  }

  /**
   * Creates a new event after validating input data.
   * 
   * @param data - The event data to create
   * @returns Promise<Event> - The created event
   * @throws ValidationError for invalid/missing data
   * @throws ConflictError if event code already exists
   * 
   * Requirements covered:
   * - 4.1: Create new event with valid data
   * - 4.2: Reject duplicate event code
   * - 4.3: Reject missing required fields
   * - 4.5: Validate category is one of: concert, conference, sports, theatre
   * - 4.6: Validate ticket price is a positive number
   * - 4.7: Validate seats available is a positive whole number
   */
  async create(data: CreateEventDTO): Promise<Event> {
    // 1. Trim and validate required string fields
    const eventCode = data.eventCode?.trim();
    const name = data.name?.trim();
    const venue = data.venue?.trim();
    
    if (!eventCode) {
      throw new ValidationError('Event code is required');
    }
    if (!name) {
      throw new ValidationError('Event name is required');
    }
    if (!venue) {
      throw new ValidationError('Venue is required');
    }
    
    // 2. Validate category
    if (!data.category || !VALID_CATEGORIES.includes(data.category as EventCategory)) {
      throw new ValidationError('Invalid event category');
    }
    
    // 3. Validate dateTime
    if (!data.dateTime || isNaN(Date.parse(data.dateTime))) {
      throw new ValidationError('Valid date/time is required');
    }
    
    // 4. Validate ticketPrice
    if (data.ticketPrice === undefined || data.ticketPrice <= 0) {
      throw new ValidationError('Ticket price must be positive');
    }
    
    // 5. Validate seatsAvailable
    if (data.seatsAvailable === undefined || 
        data.seatsAvailable < 1 || 
        !Number.isInteger(data.seatsAvailable)) {
      throw new ValidationError('Seats available must be a positive whole number');
    }
    
    // 6. Check for duplicate event code
    const existing = await this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new ConflictError('Event code already exists');
    }
    
    // 7. Create event
    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category: data.category,
      dateTime: new Date(data.dateTime),
      ticketPrice: data.ticketPrice,
      seatsAvailable: data.seatsAvailable
    });
  }

  /**
   * Updates an existing event after validating input data.
   * 
   * @param id - The ID of the event to update
   * @param data - The event data to update (partial update supported)
   * @returns Promise<Event> - The updated event
   * @throws NotFoundError if event does not exist
   * @throws ConflictError if event code already exists on another event
   * @throws ValidationError for invalid data
   * 
   * Requirements covered:
   * - 7.1: Update event and return updated details
   * - 7.2: Reject update to duplicate event code
   * - 7.4: Return not found error for non-existent event
   * 
   * Task: 4.13 (Tests) & 4.14 (Implementation)
   */
  async update(id: string, data: UpdateEventDTO): Promise<Event> {
    // 1. Check event exists first
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event');
    }

    // 2. Validate and normalize data - build normalized update data
    const normalizedData: {
      eventCode?: string;
      name?: string;
      venue?: string;
      category?: EventCategory;
      dateTime?: Date;
      ticketPrice?: number;
      seatsAvailable?: number;
    } = {};

    // Validate and normalize eventCode if provided
    if (data.eventCode !== undefined) {
      const eventCode = data.eventCode.trim();
      if (!eventCode) {
        throw new ValidationError('Event code cannot be empty');
      }
      // Check uniqueness only if changing to a different code
      if (eventCode !== existing.eventCode) {
        const duplicate = await this.eventRepository.findByEventCode(eventCode);
        if (duplicate) {
          throw new ConflictError('Event code already exists');
        }
      }
      normalizedData.eventCode = eventCode;
    }

    // Validate and normalize name if provided
    if (data.name !== undefined) {
      const name = data.name.trim();
      if (!name) {
        throw new ValidationError('Event name cannot be empty');
      }
      normalizedData.name = name;
    }

    // Validate and normalize venue if provided
    if (data.venue !== undefined) {
      const venue = data.venue.trim();
      if (!venue) {
        throw new ValidationError('Venue cannot be empty');
      }
      normalizedData.venue = venue;
    }

    // Validate category if provided
    if (data.category !== undefined) {
      if (!VALID_CATEGORIES.includes(data.category as EventCategory)) {
        throw new ValidationError('Invalid event category');
      }
      normalizedData.category = data.category;
    }

    // Validate dateTime if provided
    if (data.dateTime !== undefined) {
      if (!data.dateTime || isNaN(Date.parse(data.dateTime))) {
        throw new ValidationError('Valid date/time is required');
      }
      normalizedData.dateTime = new Date(data.dateTime);
    }

    // Validate ticketPrice if provided
    if (data.ticketPrice !== undefined) {
      if (data.ticketPrice <= 0) {
        throw new ValidationError('Ticket price must be positive');
      }
      normalizedData.ticketPrice = data.ticketPrice;
    }

    // Validate seatsAvailable if provided
    if (data.seatsAvailable !== undefined) {
      if (data.seatsAvailable < 1 || !Number.isInteger(data.seatsAvailable)) {
        throw new ValidationError('Seats available must be a positive whole number');
      }
      normalizedData.seatsAvailable = data.seatsAvailable;
    }

    // 3. Call repository update
    return this.eventRepository.update(id, normalizedData);
  }

  /**
   * Finds an event by ID.
   * 
   * @param id - The ID of the event to find
   * @returns Promise<Event | null> - The event if found, null otherwise
   */
  async findById(id: string): Promise<Event | null> {
    return this.eventRepository.findById(id);
  }

  /**
   * Deletes an event by ID.
   * 
   * @param id - The ID of the event to delete
   * @returns Promise<void>
   * @throws NotFoundError if event does not exist
   * 
   * Requirements covered:
   * - 8.1: Remove the event and return success confirmation
   * - 8.3: Return not found error for non-existent event
   * 
   * Task: 4.15 (Tests) & 4.16 (Implementation)
   */
  async delete(id: string): Promise<void> {
    // 1. Check event exists
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event');
    }
    
    // 2. Delete event
    await this.eventRepository.delete(id);
  }

  /**
   * Adds seats to an existing event.
   * 
   * @param id - The ID of the event to add seats to
   * @param seats - The number of seats to add (must be positive whole number)
   * @returns Promise<Event> - The updated event with increased seats available
   * @throws NotFoundError if event does not exist
   * @throws ValidationError for invalid seat count (zero, negative, or non-integer)
   * 
   * Requirements covered:
   * - 10.1: Increase event's seats available by the specified amount
   * - 10.3: Return not found error for non-existent event
   * - 10.4: Reject request with invalid seat count (zero, negative, or non-integer)
   * 
   * Task: 4.17 (Tests) & 4.18 (Implementation)
   */
  async addSeats(id: string, seats: number): Promise<Event> {
    // 1. Validate seats is a positive whole number
    if (seats === undefined || seats === null) {
      throw new ValidationError('Seats is required');
    }
    if (seats <= 0) {
      throw new ValidationError('Seats must be a positive number');
    }
    if (!Number.isInteger(seats)) {
      throw new ValidationError('Seats must be a whole number');
    }
    
    // 2. Check event exists
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event');
    }
    
    // 3. Add seats
    return this.eventRepository.updateSeats(id, seats);
  }
}

// Export singleton instance for convenience
export const eventService = new EventService(new EventRepository());
