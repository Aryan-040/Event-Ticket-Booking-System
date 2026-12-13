/**
 * Event Repository
 * 
 * This repository handles all database operations for event data.
 * It follows the Repository Pattern to decouple business logic from data access.
 * 
 * Requirements covered:
 * - 4.1: Create new event
 * - 4.2: Reject duplicate event code
 * - 5.1: Return all events whose date/time is in the future
 * - 5.2: Sort events by date_time ascending (soonest first)
 * - 7.1: Update event and return the updated details
 * - 7.2: Reject updating event code to one that already exists
 * - 7.4: Return not found error for non-existent event
 * - 8.1: Remove the event and return success confirmation
 * - 8.3: Return not found error for non-existent event
 * 
 * Task: 4.2 - Implement EventRepository basic methods
 * Task: 4.6 - Implement EventRepository update and delete methods
 */

import { query } from '../config/database';
import {
  Event,
  CreateEventData,
  UpdateEventData,
  EventSearchCriteria,
  EventRow,
  mapEventRowToEvent,
} from '../models';
import { NotFoundError, ValidationError } from '../middleware/errors';

/**
 * EventRepository handles database operations for events.
 * 
 * Methods:
 * - create(data: CreateEventData): Promise<Event> - Creates a new event
 * - findById(id: string): Promise<Event | null> - Find event by ID
 * - findByEventCode(code: string): Promise<Event | null> - Find event by event code
 * - findAllUpcoming(): Promise<Event[]> - Find all upcoming events (sorted by date)
 * - search(criteria: EventSearchCriteria): Promise<Event[]> - Search events with filters
 * - update(id: string, data: UpdateEventData): Promise<Event> - Update an existing event
 * - delete(id: string): Promise<void> - Delete an event
 */
export class EventRepository {
  /**
   * Creates a new event in the database.
   * 
   * @param data - The event data to create (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
   * @returns Promise<Event> - The created event with generated ID
   * @throws Error if event code already exists (duplicate key violation - PostgreSQL code 23505)
   * 
   * Requirements covered:
   * - 4.1: Create new event with valid data
   * - 4.2: Reject duplicate event code
   */
  async create(data: CreateEventData): Promise<Event> {
    const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = data;

    const sql = `
      INSERT INTO events (event_code, name, venue, category, date_time, ticket_price, seats_available)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await query<EventRow>(sql, [
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    ]);

    const row = result.rows[0];

    if (!row) {
      throw new Error('Failed to create event: no row returned');
    }

    // Map the database row to an Event object (converts snake_case to camelCase)
    return mapEventRowToEvent(row);
  }

  /**
   * Finds an event by its ID.
   * 
   * @param id - The event UUID to search for
   * @returns Promise<Event | null> - The event, or null if not found
   */
  async findById(id: string): Promise<Event | null> {
    const sql = `
      SELECT *
      FROM events
      WHERE id = $1
    `;

    const result = await query<EventRow>(sql, [id]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to an Event object
    return mapEventRowToEvent(row);
  }

  /**
   * Finds an event by its event code.
   * Event codes are unique identifiers assigned by admins.
   * Event code lookup is case-sensitive.
   * 
   * @param eventCode - The event code to search for
   * @returns Promise<Event | null> - The event, or null if not found
   */
  async findByEventCode(eventCode: string): Promise<Event | null> {
    const sql = `
      SELECT *
      FROM events
      WHERE event_code = $1
    `;

    const result = await query<EventRow>(sql, [eventCode]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to an Event object
    return mapEventRowToEvent(row);
  }

  /**
   * Finds all upcoming events (events with date_time in the future).
   * Results are sorted by date_time in ascending order (soonest first).
   * 
   * @returns Promise<Event[]> - Array of upcoming events, sorted by date ascending
   * 
   * Requirements covered:
   * - 5.1: Return all events whose date/time is in the future
   * - 5.2: Sort events by date_time ascending (soonest first)
   * - 5.3: Include all event fields
   */
  async findAllUpcoming(): Promise<Event[]> {
    // Using single-line SQL to ensure regex matching in tests works correctly
    const sql = 'SELECT * FROM events WHERE date_time > NOW() ORDER BY date_time ASC';

    const result = await query<EventRow>(sql, []);
    
    // Map each database row to an Event object
    return result.rows.map(mapEventRowToEvent);
  }

  /**
   * Search events by multiple criteria.
   * All criteria are combined with AND logic.
   * Only returns upcoming events (date_time > NOW()).
   * 
   * @param criteria - Search criteria (name, venue, category, date range, price range)
   * @returns Promise<Event[]> - Array of matching events, sorted by date ascending
   * 
   * Requirements covered:
   * - 6.1: Return events whose name contains the search term (case-insensitive)
   * - 6.2: Return events at the specified venue
   * - 6.3: Return events in the specified category
   * - 6.4: Return events within that date range
   * - 6.5: Return events with ticket prices within that range
   * - 6.6: Return events matching all specified criteria (AND logic)
   * 
   * Task: 4.4 - Implement EventRepository search method
   */
  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    // Build dynamic SQL query - start with base query for upcoming events only
    let sql = 'SELECT * FROM events WHERE date_time > NOW()';
    const params: unknown[] = [];
    let paramIndex = 1;

    // 6.1: Name search - case-insensitive using ILIKE with partial match
    if (criteria.name) {
      sql += ` AND name ILIKE $${paramIndex++}`;
      params.push(`%${criteria.name}%`);
    }

    // 6.2: Venue filter - exact match
    if (criteria.venue) {
      sql += ` AND venue = $${paramIndex++}`;
      params.push(criteria.venue);
    }

    // 6.3: Category filter - exact match
    if (criteria.category) {
      sql += ` AND category = $${paramIndex++}`;
      params.push(criteria.category);
    }

    // 6.4: Date range filters
    if (criteria.startDate) {
      sql += ` AND date_time >= $${paramIndex++}`;
      params.push(criteria.startDate);
    }
    if (criteria.endDate) {
      sql += ` AND date_time <= $${paramIndex++}`;
      params.push(criteria.endDate);
    }

    // 6.5: Price range filters
    if (criteria.minPrice !== undefined) {
      sql += ` AND ticket_price >= $${paramIndex++}`;
      params.push(criteria.minPrice);
    }
    if (criteria.maxPrice !== undefined) {
      sql += ` AND ticket_price <= $${paramIndex++}`;
      params.push(criteria.maxPrice);
    }

    // Sort by date_time ascending (soonest first)
    sql += ' ORDER BY date_time ASC';

    const result = await query<EventRow>(sql, params);
    
    // Map each database row to an Event object
    return result.rows.map(mapEventRowToEvent);
  }

  /**
   * Updates an existing event with the provided data.
   * Only the fields present in the data object are updated.
   * 
   * @param id - The event UUID to update
   * @param data - Partial event data to update
   * @returns Promise<Event> - The updated event
   * @throws NotFoundError if event doesn't exist
   * @throws Error if updating event code to a duplicate (PostgreSQL code 23505)
   * 
   * Requirements covered:
   * - 7.1: Update event and return the updated details
   * - 7.2: Reject updating event code to one that already exists
   * - 7.4: Return not found error for non-existent event
   * 
   * Task: 4.6 - Implement EventRepository update and delete methods
   */
  async update(id: string, data: UpdateEventData): Promise<Event> {
    // Build dynamic UPDATE query with only provided fields
    const setClauses: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    // Mapping from UpdateEventData properties to database column names
    const fieldMappings: Record<string, string> = {
      eventCode: 'event_code',
      name: 'name',
      venue: 'venue',
      category: 'category',
      dateTime: 'date_time',
      ticketPrice: 'ticket_price',
      seatsAvailable: 'seats_available',
    };

    // Build SET clauses for provided fields only
    for (const [field, column] of Object.entries(fieldMappings)) {
      const value = data[field as keyof UpdateEventData];
      if (value !== undefined) {
        setClauses.push(`${column} = $${paramIndex++}`);
        params.push(value);
      }
    }

    // Always update updated_at to NOW()
    setClauses.push(`updated_at = NOW()`);

    // Add the event ID as the last parameter
    params.push(id);

    const sql = `
      UPDATE events
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await query<EventRow>(sql, params);
    const row = result.rows[0];

    // If no rows returned, the event doesn't exist
    if (!row) {
      throw new NotFoundError('Event');
    }

    // Map the database row to an Event object
    return mapEventRowToEvent(row);
  }

  /**
   * Deletes an event from the database.
   * 
   * @param id - The event UUID to delete
   * @throws NotFoundError if event doesn't exist
   * 
   * Requirements covered:
   * - 8.1: Remove the event and return success confirmation
   * - 8.3: Return not found error for non-existent event
   * 
   * Task: 4.6 - Implement EventRepository update and delete methods
   */
  async delete(id: string): Promise<void> {
    const sql = 'DELETE FROM events WHERE id = $1';

    const result = await query(sql, [id]);

    // If rowCount === 0, the event doesn't exist
    if (result.rowCount === 0) {
      throw new NotFoundError('Event');
    }
  }

  /**
   * Updates the seats available for an event by a delta amount.
   * Uses atomic increment/decrement to prevent race conditions.
   * 
   * @param id - The event UUID to update
   * @param delta - The amount to add (positive) or subtract (negative) from seats_available
   * @returns Promise<Event> - The updated event
   * @throws NotFoundError if event doesn't exist
   * @throws ValidationError if update would result in negative seats
   * 
   * Requirements covered:
   * - 10.1: Increase the event's seats available (positive delta)
   * - 9.1: Decrease seats available when booking (negative delta)
   * - 12.1: Return cancelled tickets to seats available (positive delta from cancel)
   * 
   * Task: 4.8 - Implement EventRepository updateSeats method
   */
  async updateSeats(id: string, delta: number): Promise<Event> {
    // Use atomic UPDATE with CHECK to prevent negative seats
    // The WHERE clause ensures seats_available + delta >= 0
    const sql = `
      UPDATE events 
      SET seats_available = seats_available + $2,
          updated_at = NOW()
      WHERE id = $1 AND seats_available + $2 >= 0
      RETURNING *
    `;

    const result = await query<EventRow>(sql, [id, delta]);

    if (result.rowCount === 0) {
      // Could be: event not found OR would result in negative seats
      // Check if the event exists to determine the error type
      const event = await this.findById(id);
      if (!event) {
        throw new NotFoundError('Event');
      }
      // Event exists but update would make seats negative
      throw new ValidationError('Cannot reduce seats below zero');
    }

    const row = result.rows[0];
    if (!row) {
      throw new Error('Failed to update seats: no row returned');
    }

    return mapEventRowToEvent(row);
  }
}

// Export singleton instance for convenience
export const eventRepository = new EventRepository();

// Re-export types for use in other modules
export type { EventRow };
