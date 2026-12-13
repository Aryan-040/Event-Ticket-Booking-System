/**
 * BookingService
 * 
 * This service handles business logic for booking operations.
 * It validates input data and coordinates with BookingRepository and EventRepository.
 * 
 * Requirements covered:
 * - 9.1: Create booking record with status "confirmed" and decrease seats available
 * - 9.2: Reject ticket count less than 1
 * - 9.3: Reject ticket count exceeding seats available
 * - 9.4: Reject non-integer ticket count
 * - 9.5: Reject booking for past events
 * - 9.6: Store booking with all required fields
 * - 9.7: Calculate total price using ticket price × tickets
 * 
 * Task: 5.7 - Implement BookingService createBooking with transaction
 * (Stub created for TDD - tests written first in Task 5.6)
 */

import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { Booking, BookingWithEvent } from '../models';
import { ValidationError, NotFoundError, ForbiddenError } from '../middleware/errors';

/**
 * BookingService handles business logic for booking operations.
 */
export class BookingService {
  constructor(
    private bookingRepository: BookingRepository,
    private eventRepository: EventRepository
  ) {}

  /**
   * Creates a new booking for a user.
   * 
   * @param userId - The ID of the user making the booking
   * @param eventId - The ID of the event to book
   * @param tickets - Number of tickets to book
   * @returns Promise<Booking> - The created booking
   * @throws ValidationError for invalid ticket count (< 1, non-integer)
   * @throws NotFoundError if event does not exist
   * @throws ValidationError if tickets exceed available seats
   * @throws ValidationError if event date has passed
   * 
   * Requirements covered:
   * - 9.1: Create booking and decrease seats
   * - 9.2: Reject ticket count < 1
   * - 9.3: Reject when tickets exceed seats
   * - 9.4: Reject non-integer ticket count
   * - 9.5: Reject past events
   * - 9.7: Calculate total price correctly
   */
  async createBooking(userId: string, eventId: string, tickets: number): Promise<Booking> {
    // Step 1: Validate tickets - must be a positive integer (Requirement 9.2, 9.4)
    if (!Number.isInteger(tickets)) {
      throw new ValidationError('Ticket count must be a whole number (integer)');
    }
    
    if (tickets < 1) {
      throw new ValidationError('Ticket count must be at least 1');
    }

    // Step 2: Fetch event and check existence
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event');
    }

    // Step 3: Check event not in past (Requirement 9.5)
    const now = new Date();
    if (event.dateTime <= now) {
      throw new ValidationError('Cannot book tickets for an event that has already passed');
    }

    // Step 4: Check seats available (Requirement 9.3)
    if (tickets > event.seatsAvailable) {
      throw new ValidationError('Insufficient seats available for this event');
    }

    // Step 5: Calculate total price (Requirement 9.7)
    const totalPrice = event.ticketPrice * tickets;

    // Step 6: Execute transaction - decrease seats, then create booking
    // The updateSeats method handles the atomic seat decrement
    await this.eventRepository.updateSeats(eventId, -tickets);

    // Create booking record with status "confirmed" (Requirement 9.1, 9.6)
    const booking = await this.bookingRepository.create({
      userId,
      eventId,
      tickets,
      totalPrice,
      status: 'confirmed',
    });

    return booking;
  }

  /**
   * Gets all bookings for a user with event details.
   * 
   * @param userId - The ID of the user
   * @returns Promise<BookingWithEvent[]> - Array of bookings with event details, sorted by booking date descending
   * 
   * Requirements covered:
   * - 11.1: Return all bookings made by that user
   * - 11.2: Include event details (name, venue, date/time), tickets, total price, booking date, status
   * - 11.3: Return bookings sorted by booking date/time descending (most recent first)
   * 
   * Task: 5.9 - Implement BookingService getUserBookings
   */
  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    // Repository handles joining with events table and sorting by bookingDate DESC
    return this.bookingRepository.findByUserId(userId);
  }

  /**
   * Cancels an existing booking.
   * 
   * @param bookingId - The ID of the booking to cancel
   * @param userId - The ID of the user requesting cancellation
   * @returns Promise<Booking> - The cancelled booking
   * @throws NotFoundError if booking does not exist (Requirement 12.5)
   * @throws ForbiddenError if user is not the booking owner (Requirement 12.2)
   * @throws ValidationError if booking is already cancelled (Requirement 12.4)
   * @throws ValidationError if event has already started (Requirement 12.3)
   * @throws NotFoundError if event does not exist
   * 
   * Requirements covered:
   * - 12.1: Mark as cancelled and return tickets to seats available
   * - 12.2: Only owner can cancel
   * - 12.3: Cannot cancel after event started
   * - 12.4: Cannot cancel already cancelled booking
   * - 12.5: Not found for non-existent booking
   * 
   * Task: 5.12 - Implement BookingService cancelBooking with transaction
   */
  async cancelBooking(bookingId: string, userId: string): Promise<Booking> {
    // Step 1: Fetch booking and check existence (Requirement 12.5)
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking');
    }

    // Step 2: Verify ownership - user must be the booking owner (Requirement 12.2)
    if (booking.userId !== userId) {
      throw new ForbiddenError('Access denied: You are not the owner of this booking');
    }

    // Step 3: Check not already cancelled (Requirement 12.4)
    if (booking.status === 'cancelled') {
      throw new ValidationError('Booking is already cancelled');
    }

    // Step 4: Fetch event and check not started (Requirement 12.3)
    const event = await this.eventRepository.findById(booking.eventId);
    if (!event) {
      throw new NotFoundError('Event');
    }

    const now = new Date();
    if (event.dateTime <= now) {
      throw new ValidationError('Cannot cancel booking for an event that has already started');
    }

    // Step 5: Return tickets to seats (Requirement 12.1)
    // Use positive delta to increase seats available
    await this.eventRepository.updateSeats(booking.eventId, booking.tickets);

    // Step 6: Update booking status to 'cancelled' (Requirement 12.1)
    const cancelledBooking = await this.bookingRepository.updateStatus(bookingId, 'cancelled');

    if (!cancelledBooking) {
      // This shouldn't happen since we already verified the booking exists
      throw new NotFoundError('Booking');
    }

    // Step 7: Return the cancelled booking
    return cancelledBooking;
  }
}

// Export singleton instance for convenience
export const bookingService = new BookingService(
  new BookingRepository(),
  new EventRepository()
);
