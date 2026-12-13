/**
 * BookingRepository
 * 
 * Data access layer for booking operations.
 * This repository handles all database operations for booking data.
 * It follows the Repository Pattern to decouple business logic from data access.
 * 
 * Requirements covered:
 * - 9.6: Store each booking with booking ID, user ID, event ID, number of tickets, total price, booking date/time, and status
 * - 11.1: Return all bookings made by a user
 * - 11.3: Return bookings sorted by booking date/time descending (most recent first)
 * 
 * Task: 5.2 - Implement BookingRepository basic methods
 */

import { query } from '../config/database';
import {
  Booking,
  BookingWithEvent,
  CreateBookingData,
  BookingRow,
  BookingWithEventRow,
  BookingStatus,
  mapBookingRowToBooking,
  mapBookingWithEventRowToBookingWithEvent,
} from '../models';

/**
 * BookingRepository handles database operations for bookings.
 * 
 * Methods:
 * - create(data: CreateBookingData): Promise<Booking> - Creates a new booking
 * - findById(id: string): Promise<Booking | null> - Find booking by ID
 * - findByUserId(userId: string): Promise<BookingWithEvent[]> - Find all bookings for a user with event details
 */
export class BookingRepository {
  /**
   * Creates a new booking in the database.
   * Generates a UUID for the booking ID, sets status to 'confirmed' by default,
   * and sets bookingDate to the current timestamp.
   * 
   * @param data - Booking data to create (userId, eventId, tickets, totalPrice, optional status)
   * @returns The created booking with generated ID
   * 
   * Requirements covered:
   * - 9.6: Store each booking with booking ID, user ID, event ID, number of tickets, total price, booking date/time, and status
   */
  async create(data: CreateBookingData): Promise<Booking> {
    const { userId, eventId, tickets, totalPrice, status = 'confirmed' } = data;

    const sql = `
      INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booking_date)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    `;

    const result = await query<BookingRow>(sql, [
      userId,
      eventId,
      tickets,
      totalPrice,
      status,
    ]);

    const row = result.rows[0];

    if (!row) {
      throw new Error('Failed to create booking: no row returned');
    }

    // Map the database row to a Booking object (converts snake_case to camelCase)
    return mapBookingRowToBooking(row);
  }

  /**
   * Finds a booking by its ID.
   * 
   * @param id - Booking ID to search for
   * @returns The booking if found, null otherwise
   */
  async findById(id: string): Promise<Booking | null> {
    const sql = `
      SELECT *
      FROM bookings
      WHERE id = $1
    `;

    const result = await query<BookingRow>(sql, [id]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to a Booking object
    return mapBookingRowToBooking(row);
  }

  /**
   * Finds all bookings for a user with event details.
   * Returns bookings sorted by booking date descending (most recent first).
   * JOINs with the events table to include event information.
   * 
   * @param userId - User ID to find bookings for
   * @returns Array of bookings with event details, sorted by booking date DESC
   * 
   * Requirements covered:
   * - 11.1: Return all bookings made by a user
   * - 11.3: Return bookings sorted by booking date/time descending (most recent first)
   */
  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const sql = `
      SELECT 
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.status,
        b.booking_date,
        b.created_at,
        b.updated_at,
        e.event_code,
        e.name AS event_name,
        e.venue,
        e.category,
        e.date_time,
        e.ticket_price,
        e.seats_available,
        e.created_at AS event_created_at,
        e.updated_at AS event_updated_at
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.user_id = $1
      ORDER BY b.booking_date DESC
    `;

    const result = await query<BookingWithEventRow>(sql, [userId]);
    
    // Map each database row to a BookingWithEvent object
    return result.rows.map(mapBookingWithEventRowToBookingWithEvent);
  }

  /**
   * Updates the status of a booking.
   * Also updates the updatedAt timestamp.
   * 
   * @param id - Booking ID to update
   * @param status - New booking status ('confirmed' or 'cancelled')
   * @returns The updated booking, or null if booking not found
   * 
   * Requirements covered:
   * - 12.1: Mark the booking as "cancelled" - this method enables status changes
   * 
   * Task: 5.4 - Implement BookingRepository updateStatus method
   */
  async updateStatus(id: string, status: BookingStatus): Promise<Booking | null> {
    const sql = `UPDATE bookings SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;

    const result = await query<BookingRow>(sql, [status, id]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to a Booking object (converts snake_case to camelCase)
    return mapBookingRowToBooking(row);
  }
}

// Export singleton instance for convenience
export const bookingRepository = new BookingRepository();

