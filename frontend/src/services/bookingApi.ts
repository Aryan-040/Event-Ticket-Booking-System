import { api } from './api';
import type { Booking, BookingWithEvent } from '../types';

/**
 * Request payload for booking tickets.
 */
export interface BookTicketsRequest {
  tickets: number;
}

/**
 * Booking API service module.
 * Wraps the base API client for booking-related API calls.
 */
export const bookingApi = {
  /**
   * Book tickets for an event.
   * @param eventId - The ID of the event to book tickets for
   * @param tickets - The number of tickets to book
   * @returns Promise with the created booking
   */
  book: (eventId: string, tickets: number) =>
    api.post<{ data: Booking }>(`/events/${eventId}/book`, { tickets }),

  /**
   * Get current user's bookings.
   * @returns Promise with array of user's bookings including event details
   */
  getMyBookings: () =>
    api.get<{ data: BookingWithEvent[] }>('/bookings/me'),

  /**
   * Cancel a booking.
   * @param bookingId - The ID of the booking to cancel
   * @returns Promise with the cancelled booking
   */
  cancel: (bookingId: string) =>
    api.post<{ data: Booking }>(`/bookings/${bookingId}/cancel`, {}),
};
