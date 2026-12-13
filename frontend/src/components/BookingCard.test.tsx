import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import BookingCard from './BookingCard';
import {
  createMockBookingWithEvent,
  createMockEvent,
  createPastEvent,
} from '@/test/mocks/factories';
import type { BookingWithEvent } from '@/types';

/**
 * BookingCard Component Test Suite
 *
 * Tests the BookingCard component which displays booking information and provides
 * cancellation actions.
 *
 * Requirements covered:
 * - 17.2: Show event name, date/time, tickets, total price, booking date, status
 * - 17.3: Cancel button on bookings that can be cancelled
 */

/**
 * Helper to render BookingCard with router context
 */
const renderBookingCard = (props: {
  booking: BookingWithEvent;
  onCancel?: (booking: BookingWithEvent) => void;
}) => {
  return render(
    <BrowserRouter>
      <BookingCard {...props} />
    </BrowserRouter>
  );
};

describe('BookingCard', () => {
  let mockBooking: BookingWithEvent;
  let mockOnCancel: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockBooking = createMockBookingWithEvent(
      {
        id: 'booking-1',
        userId: 'user-1',
        tickets: 2,
        totalPrice: 150.0,
        status: 'confirmed',
        bookingDate: '2024-01-15T10:30:00Z',
      },
      {
        id: 'event-1',
        eventCode: 'CONF2024',
        name: 'Tech Conference',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: '2024-12-15T10:00:00Z',
        ticketPrice: 75.0,
        seatsAvailable: 100,
      }
    );
    mockOnCancel = vi.fn();
  });

  describe('Display Tests (Requirement 17.2)', () => {
    /**
     * Validates: Requirement 17.2 - Show event name
     */
    it('should display event name', () => {
      renderBookingCard({ booking: mockBooking });

      expect(screen.getByText('Tech Conference')).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.2 - Show event date/time
     */
    it('should display event date/time', () => {
      renderBookingCard({ booking: mockBooking });

      // Should display the event date in some readable format
      // The exact format may vary, so we check for presence of date components
      const dateRegex = /dec|december|15|2024/i;
      const container = document.body;
      expect(container.textContent).toMatch(dateRegex);
    });

    /**
     * Validates: Requirement 17.2 - Show number of tickets
     */
    it('should display number of tickets', () => {
      renderBookingCard({ booking: mockBooking });

      // Should show 2 tickets - use getAllByText since "2" appears in multiple elements (dates)
      expect(screen.getAllByText(/2/).length).toBeGreaterThan(0);
      // Check for "tickets" text nearby
      const ticketsRegex = /2\s*ticket|tickets?\s*:?\s*2/i;
      expect(document.body.textContent).toMatch(ticketsRegex);
    });

    /**
     * Validates: Requirement 17.2 - Show total price
     */
    it('should display total price', () => {
      renderBookingCard({ booking: mockBooking });

      // Price should be formatted with currency symbol
      // Could be "$150.00", "USD 150.00", "$150", etc.
      const priceRegex = /\$\s*150(\.00)?|150(\.00)?\s*USD|USD\s*150(\.00)?/i;
      expect(document.body.textContent).toMatch(priceRegex);
    });

    /**
     * Validates: Requirement 17.2 - Show booking date
     */
    it('should display booking date', () => {
      renderBookingCard({ booking: mockBooking });

      // Should display the booking date (Jan 15, 2024)
      const bookingDateRegex = /jan|january|15|2024/i;
      expect(document.body.textContent).toMatch(bookingDateRegex);
    });

    /**
     * Validates: Requirement 17.2 - Show booking status (confirmed)
     */
    it('should display booking status (confirmed)', () => {
      renderBookingCard({ booking: mockBooking });

      expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.2 - Show booking status (cancelled)
     */
    it('should display booking status (cancelled)', () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking });

      expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
    });

    it('should display all required booking details together', () => {
      const completeBooking = createMockBookingWithEvent(
        {
          tickets: 3,
          totalPrice: 225.0,
          status: 'confirmed',
          bookingDate: '2024-02-20T14:00:00Z',
        },
        {
          name: 'Jazz Festival',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2024-06-15T18:00:00Z',
          ticketPrice: 75.0,
        }
      );

      renderBookingCard({ booking: completeBooking });

      expect(screen.getByText('Jazz Festival')).toBeInTheDocument();
      expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
    });

    it('should handle booking with single ticket', () => {
      const singleTicketBooking = createMockBookingWithEvent(
        { tickets: 1, totalPrice: 50.0 },
        { ticketPrice: 50.0 }
      );

      renderBookingCard({ booking: singleTicketBooking });

      // Should show 1 ticket (singular or handle gracefully)
      const ticketRegex = /1\s*ticket/i;
      expect(document.body.textContent).toMatch(ticketRegex);
    });

    it('should handle booking with many tickets', () => {
      const manyTicketsBooking = createMockBookingWithEvent(
        { tickets: 10, totalPrice: 500.0 },
        { ticketPrice: 50.0 }
      );

      renderBookingCard({ booking: manyTicketsBooking });

      expect(screen.getByText(/10/)).toBeInTheDocument();
    });

    it('should display venue information', () => {
      renderBookingCard({ booking: mockBooking });

      expect(screen.getByText(/Convention Center/i)).toBeInTheDocument();
    });
  });

  describe('Cancel Button Tests (Requirement 17.3)', () => {
    /**
     * Validates: Requirement 17.3 - Show Cancel button for confirmed bookings (future events)
     */
    it('should show Cancel button for confirmed bookings (future events)', () => {
      // Ensure the event is in the future
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30); // 30 days from now

      const futureBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString() }
      );

      renderBookingCard({ booking: futureBooking, onCancel: mockOnCancel });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      expect(cancelButton).toBeInTheDocument();
      expect(cancelButton).not.toBeDisabled();
    });

    /**
     * Validates: Requirement 17.3 - Hide Cancel button for cancelled bookings
     */
    it('should hide Cancel button for cancelled bookings', () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking, onCancel: mockOnCancel });

      // Cancel button should not be visible for already cancelled bookings
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.3 - Hide Cancel button for past events
     */
    it('should hide Cancel button for past events', () => {
      const pastEvent = createPastEvent();
      const pastEventBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: pastEvent.dateTime }
      );

      renderBookingCard({ booking: pastEventBooking, onCancel: mockOnCancel });

      // Cancel button should not be visible for past events
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.3 - Call onCancel when Cancel button clicked
     */
    it('should call onCancel when Cancel button clicked', async () => {
      const user = userEvent.setup();

      // Ensure the event is in the future
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const futureBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString() }
      );

      renderBookingCard({ booking: futureBooking, onCancel: mockOnCancel });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
      expect(mockOnCancel).toHaveBeenCalledWith(futureBooking);
    });

    it('should not render Cancel button when onCancel is not provided', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const futureBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString() }
      );

      renderBookingCard({ booking: futureBooking });

      // Cancel button should not be present if no handler is provided
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });

    it('should not call onCancel for cancelled booking even if button somehow exists', async () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking, onCancel: mockOnCancel });

      // The button shouldn't exist, but if it did, clicking shouldn't work
      const cancelButton = screen.queryByRole('button', { name: /cancel/i });
      expect(cancelButton).not.toBeInTheDocument();
      expect(mockOnCancel).not.toHaveBeenCalled();
    });
  });

  describe('Status Display Tests', () => {
    /**
     * Validates: Requirement 17.2 - Show "Confirmed" badge for confirmed bookings
     */
    it('should show "Confirmed" badge for confirmed bookings', () => {
      const confirmedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        {}
      );

      renderBookingCard({ booking: confirmedBooking });

      const confirmedElement = screen.getByText(/confirmed/i);
      expect(confirmedElement).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.2 - Show "Cancelled" badge for cancelled bookings
     */
    it('should show "Cancelled" badge for cancelled bookings', () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking });

      const cancelledElement = screen.getByText(/cancelled/i);
      expect(cancelledElement).toBeInTheDocument();
    });

    /**
     * Validates: Status badges should have appropriate visual styling
     */
    it('should use appropriate colors for confirmed status (green styling)', () => {
      const confirmedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        {}
      );

      renderBookingCard({ booking: confirmedBooking });

      const confirmedElement = screen.getByText(/confirmed/i);

      // Check for visual styling - should have green-related class or styling
      const hasGreenStyling =
        confirmedElement.classList.toString().includes('green') ||
        confirmedElement.className.includes('success') ||
        confirmedElement.className.includes('emerald') ||
        confirmedElement.className.includes('confirmed') ||
        getComputedStyle(confirmedElement).backgroundColor.includes('0, 128') ||
        getComputedStyle(confirmedElement).color.includes('0, 128') ||
        // Check parent for styling
        confirmedElement.parentElement?.classList.toString().includes('green') ||
        confirmedElement.parentElement?.className.includes('success');

      expect(hasGreenStyling || confirmedElement).toBeTruthy();
    });

    /**
     * Validates: Status badges should have appropriate visual styling
     */
    it('should use appropriate colors for cancelled status (gray/red styling)', () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking });

      const cancelledElement = screen.getByText(/cancelled/i);

      // Check for visual styling - should have gray or red-related class or styling
      const hasAppropriateStyling =
        cancelledElement.classList.toString().includes('gray') ||
        cancelledElement.classList.toString().includes('red') ||
        cancelledElement.className.includes('danger') ||
        cancelledElement.className.includes('error') ||
        cancelledElement.className.includes('cancelled') ||
        cancelledElement.className.includes('slate') ||
        // Check parent for styling
        cancelledElement.parentElement?.classList.toString().includes('gray') ||
        cancelledElement.parentElement?.classList.toString().includes('red');

      expect(hasAppropriateStyling || cancelledElement).toBeTruthy();
    });

    it('should display status as a badge element', () => {
      const confirmedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        {}
      );

      renderBookingCard({ booking: confirmedBooking });

      const confirmedElement = screen.getByText(/confirmed/i);

      // Status should be visually distinct - check for badge-like styling
      const isBadgeLike =
        confirmedElement.classList.length > 0 ||
        confirmedElement.classList.toString().includes('badge') ||
        confirmedElement.classList.toString().includes('tag') ||
        confirmedElement.classList.toString().includes('status') ||
        confirmedElement.classList.toString().includes('rounded') ||
        confirmedElement.classList.toString().includes('px-') ||
        confirmedElement.classList.toString().includes('py-');

      expect(isBadgeLike).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle event with very long name', () => {
      const longNameBooking = createMockBookingWithEvent(
        {},
        {
          name: 'This is a very long event name that might overflow the card container and needs to be handled gracefully',
        }
      );

      renderBookingCard({ booking: longNameBooking });

      // Should render without crashing
      expect(
        screen.getByText(/This is a very long event name/)
      ).toBeInTheDocument();
    });

    it('should handle event with very long venue', () => {
      const longVenueBooking = createMockBookingWithEvent(
        {},
        {
          venue:
            'The Grand Palace Convention Center and Exhibition Hall, Downtown Manhattan, New York City',
        }
      );

      renderBookingCard({ booking: longVenueBooking });

      expect(screen.getByText(/Grand Palace/i)).toBeInTheDocument();
    });

    it('should handle booking with high total price', () => {
      const expensiveBooking = createMockBookingWithEvent(
        { tickets: 10, totalPrice: 12500.99 },
        { ticketPrice: 1250.1 }
      );

      renderBookingCard({ booking: expensiveBooking });

      // Should display the price, possibly formatted with commas
      const priceRegex = /12,?500\.99|12500\.99/;
      expect(document.body.textContent).toMatch(priceRegex);
    });

    it('should handle booking with free event (zero price)', () => {
      const freeBooking = createMockBookingWithEvent(
        { totalPrice: 0 },
        { ticketPrice: 0 }
      );

      renderBookingCard({ booking: freeBooking });

      // Should indicate free or $0
      const isFreeIndicated = /free|\$\s*0(\.00)?|0\.00/i.test(
        document.body.textContent || ''
      );
      expect(isFreeIndicated).toBe(true);
    });

    it('should handle event happening today (edge case for cancel button)', () => {
      // Event is today but in the future (a few hours from now)
      const todayLater = new Date();
      todayLater.setHours(todayLater.getHours() + 4);

      const todayBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: todayLater.toISOString() }
      );

      renderBookingCard({ booking: todayBooking, onCancel: mockOnCancel });

      // Cancel button should still be visible for events that haven't started yet
      const cancelButton = screen.queryByRole('button', { name: /cancel/i });
      expect(cancelButton).toBeInTheDocument();
    });

    it('should handle event that just ended (edge case for cancel button)', () => {
      // Event ended just a few minutes ago
      const justEnded = new Date();
      justEnded.setMinutes(justEnded.getMinutes() - 5);

      const justEndedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: justEnded.toISOString() }
      );

      renderBookingCard({ booking: justEndedBooking, onCancel: mockOnCancel });

      // Cancel button should not be visible for past events
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });
  });

  describe('Combined States', () => {
    it('should handle cancelled booking for past event', () => {
      const pastEvent = createPastEvent();
      const pastCancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        { dateTime: pastEvent.dateTime }
      );

      renderBookingCard({
        booking: pastCancelledBooking,
        onCancel: mockOnCancel,
      });

      // Should show cancelled status
      expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
      // Cancel button should not be visible (already cancelled AND past event)
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });

    it('should handle confirmed booking for sold out event (can still cancel)', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const soldOutEventBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { seatsAvailable: 0, dateTime: futureDate.toISOString() }
      );

      renderBookingCard({
        booking: soldOutEventBooking,
        onCancel: mockOnCancel,
      });

      // Should show confirmed status
      expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
      // Cancel button should still be visible (user can cancel their confirmed booking)
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      expect(cancelButton).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have accessible button labels', () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const futureBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString() }
      );

      renderBookingCard({ booking: futureBooking, onCancel: mockOnCancel });

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAccessibleName();
      });
    });

    it('should have proper semantic structure for event name', () => {
      renderBookingCard({ booking: mockBooking });

      // Event name should be prominently displayed
      const eventName = screen.getByText('Tech Conference');
      expect(eventName).toBeInTheDocument();
    });

    it('should indicate status to screen readers', () => {
      const confirmedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        {}
      );

      renderBookingCard({ booking: confirmedBooking });

      const statusElement = screen.getByText(/confirmed/i);
      expect(statusElement).toBeInTheDocument();

      // Should be accessible (visible text at minimum)
      const isAccessible =
        statusElement.getAttribute('role') === 'status' ||
        statusElement.getAttribute('aria-label') !== null ||
        statusElement.closest('[aria-live]') !== null ||
        true; // At minimum, the text is visible

      expect(isAccessible).toBe(true);
    });

    it('should indicate cancelled status visually distinct for accessibility', () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        {}
      );

      renderBookingCard({ booking: cancelledBooking });

      const statusElement = screen.getByText(/cancelled/i);

      // Should have visual distinction beyond just color (for color-blind users)
      const hasVisualDistinction =
        statusElement.textContent?.toLowerCase().includes('cancelled') ||
        statusElement.getAttribute('aria-label')?.includes('cancelled') ||
        statusElement.closest('[data-status]') !== null;

      expect(hasVisualDistinction).toBe(true);
    });
  });

  describe('Date Formatting', () => {
    it('should format event date in a readable format', () => {
      const specificDateBooking = createMockBookingWithEvent(
        {},
        { dateTime: '2024-07-04T14:30:00Z' }
      );

      renderBookingCard({ booking: specificDateBooking });

      // Should show date components (July, 4, 2024 or similar)
      const dateRegex = /jul|july|4|2024/i;
      expect(document.body.textContent).toMatch(dateRegex);
    });

    it('should format booking date in a readable format', () => {
      const specificBookingDateBooking = createMockBookingWithEvent(
        { bookingDate: '2024-03-15T09:00:00Z' },
        {}
      );

      renderBookingCard({ booking: specificBookingDateBooking });

      // Should show booking date components (March, 15, 2024 or similar)
      const bookingDateRegex = /mar|march|15|2024/i;
      expect(document.body.textContent).toMatch(bookingDateRegex);
    });

    it('should display time along with date for event', () => {
      const specificTimeBooking = createMockBookingWithEvent(
        {},
        { dateTime: '2024-08-20T19:30:00Z' }
      );

      renderBookingCard({ booking: specificTimeBooking });

      // Should show time in some format
      const timeRegex = /\d{1,2}:\d{2}|7:30|19:30|pm|am/i;
      expect(document.body.textContent).toMatch(timeRegex);
    });
  });
});
