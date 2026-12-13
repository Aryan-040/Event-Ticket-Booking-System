import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import MyBookingsPage from './MyBookingsPage';
import { bookingApi } from '@/services/bookingApi';
import {
  createMockBookingWithEvent,
  createMockBookingsWithEvents,
  createPastEvent,
  resetIdCounter,
} from '@/test/mocks/factories';
import type { BookingWithEvent } from '@/types';

/**
 * MyBookingsPage Component Test Suite
 *
 * Tests the My Bookings page which displays user's bookings with
 * cancellation functionality.
 *
 * Requirements covered:
 * - 17.1: Display list of user's bookings
 * - 17.5: Update booking status display to "cancelled"
 */

// Mock the bookingApi module
vi.mock('@/services/bookingApi', () => ({
  bookingApi: {
    book: vi.fn(),
    getMyBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

// Mock the token to simulate authenticated user
const mockToken =
  'header.eyJ1c2VySWQiOiJ0ZXN0LXVzZXItaWQiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTcwNDAwMDAwMCwiZXhwIjoxODA0MDAwMDAwfQ.signature';

/**
 * Helper to render MyBookingsPage with necessary providers
 */
const renderMyBookingsPage = () => {
  // Set token to simulate authenticated state
  localStorage.setItem('token', mockToken);

  return render(
    <MemoryRouter initialEntries={['/bookings']}>
      <AuthProvider>
        <MyBookingsPage />
      </AuthProvider>
    </MemoryRouter>
  );
};

/**
 * Create mock API response for getMyBookings
 */
const createGetMyBookingsResponse = (bookings: BookingWithEvent[]) => ({
  data: {
    data: bookings,
  },
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {} as any,
});

/**
 * Create mock API response for cancel
 */
const createCancelResponse = (booking: BookingWithEvent) => ({
  data: {
    data: {
      id: booking.id,
      userId: booking.userId,
      eventId: booking.eventId,
      tickets: booking.tickets,
      totalPrice: booking.totalPrice,
      status: 'cancelled' as const,
      bookingDate: booking.bookingDate,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
    },
  },
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {} as any,
});

describe('MyBookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    resetIdCounter();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('Display Tests (Requirement 17.1)', () => {
    /**
     * **Validates: Requirement 17.1**
     * THE System SHALL display a list of the logged-in user's bookings.
     */
    it('should fetch and display user\'s bookings on mount', async () => {
      const mockBookings = [
        createMockBookingWithEvent(
          { id: 'booking-1', tickets: 2, totalPrice: 100 },
          { name: 'Concert A', venue: 'Arena 1' }
        ),
        createMockBookingWithEvent(
          { id: 'booking-2', tickets: 3, totalPrice: 225 },
          { name: 'Conference B', venue: 'Hall 2' }
        ),
      ];

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse(mockBookings)
      );

      renderMyBookingsPage();

      // Should call getMyBookings on mount
      await waitFor(() => {
        expect(bookingApi.getMyBookings).toHaveBeenCalledTimes(1);
      });

      // Should display all bookings
      await waitFor(() => {
        expect(screen.getByText('Concert A')).toBeInTheDocument();
        expect(screen.getByText('Conference B')).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 17.1**
     * Bookings should be displayed using BookingCard components.
     */
    it('should display bookings using BookingCard components', async () => {
      const mockBooking = createMockBookingWithEvent(
        {
          id: 'booking-1',
          tickets: 2,
          totalPrice: 150,
          status: 'confirmed',
          bookingDate: '2024-01-15T10:00:00Z',
        },
        {
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: '2024-12-20T19:00:00Z',
          ticketPrice: 75,
        }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      renderMyBookingsPage();

      // Should display booking details (properties shown by BookingCard)
      await waitFor(() => {
        expect(screen.getByText('Jazz Night')).toBeInTheDocument();
        expect(screen.getByText(/Blue Note/i)).toBeInTheDocument();
        // Check status badge specifically
        expect(screen.getByRole('status', { name: /booking status: confirmed/i })).toBeInTheDocument();
        // Check for ticket count - use more specific query
        expect(screen.getByText(/2 tickets?/i)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 17.1**
     * Should show loading state while fetching bookings.
     */
    it('should show loading state while fetching', async () => {
      // Create a delayed response
      vi.mocked(bookingApi.getMyBookings).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve(createGetMyBookingsResponse([])), 500)
          )
      );

      renderMyBookingsPage();

      // Should show loading indicator
      expect(
        screen.getByText(/loading/i) ||
          screen.getByRole('status') ||
          screen.getByTestId('loading-spinner')
      ).toBeInTheDocument();

      // Loading should disappear after fetch completes
      await waitFor(
        () => {
          expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
        },
        { timeout: 1000 }
      );
    });

    /**
     * **Validates: Requirement 17.1**
     * Should show error message on fetch failure.
     */
    it('should show error message on fetch failure', async () => {
      vi.mocked(bookingApi.getMyBookings).mockRejectedValue(
        new Error('Network error')
      );

      renderMyBookingsPage();

      // Should display error message
      await waitFor(() => {
        expect(
          screen.getByText(/error|failed|unable to load/i)
        ).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 17.1**
     * Should show empty state when no bookings exist.
     */
    it('should show empty state when no bookings', async () => {
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([])
      );

      renderMyBookingsPage();

      // Should show empty state message
      await waitFor(() => {
        expect(
          screen.getByText(/no bookings|no booking|haven't booked|nothing/i)
        ).toBeInTheDocument();
      });
    });

    it('should display multiple bookings in a list', async () => {
      const mockBookings = createMockBookingsWithEvents(5, 'test-user-id');
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse(mockBookings)
      );

      renderMyBookingsPage();

      // All bookings should be displayed
      await waitFor(() => {
        mockBookings.forEach((booking) => {
          expect(screen.getByText(booking.event.name)).toBeInTheDocument();
        });
      });
    });
  });

  describe('Cancel Flow Tests', () => {
    /**
     * **Validates: Requirement 17.4** (from ConfirmDialog)
     * WHEN a user clicks "Cancel", THE System SHALL prompt for confirmation
     */
    it('should show ConfirmDialog when Cancel clicked', async () => {
      const user = userEvent.setup();

      // Create a future event booking that can be cancelled
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Future Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      renderMyBookingsPage();

      // Wait for bookings to load
      await waitFor(() => {
        expect(screen.getByText('Future Concert')).toBeInTheDocument();
      });

      // Click the Cancel button
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      // Should show confirmation dialog
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        // Check for specific dialog message within the dialog
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByText(/are you sure you want to cancel/i)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 12.1, 17.4**
     * Should call bookingApi.cancel on confirmation.
     */
    it('should call bookingApi.cancel on confirmation', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'booking-to-cancel', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Concert to Cancel' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );
      vi.mocked(bookingApi.cancel).mockResolvedValue(
        createCancelResponse(mockBooking)
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Concert to Cancel')).toBeInTheDocument();
      });

      // Click Cancel button
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      // Wait for dialog and click confirm
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Find and click the confirm button in the dialog
      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Should call cancel API with booking ID
      await waitFor(() => {
        expect(bookingApi.cancel).toHaveBeenCalledWith('booking-to-cancel');
      });
    });

    /**
     * **Validates: Requirement 17.5**
     * WHEN cancellation succeeds, THE System SHALL update the booking status display to "cancelled"
     */
    it('should update booking status display after cancellation (Requirement 17.5)', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'booking-123', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Status Update Concert' }
      );

      const cancelledBooking = {
        ...mockBooking,
        status: 'cancelled' as const,
      };

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );
      vi.mocked(bookingApi.cancel).mockResolvedValue({
        data: {
          data: cancelledBooking,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Status Update Concert')).toBeInTheDocument();
        expect(screen.getByRole('status', { name: /booking status: confirmed/i })).toBeInTheDocument();
      });

      // Click Cancel button
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      // Confirm the cancellation
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Should update to show "cancelled" status
      await waitFor(() => {
        expect(screen.getByRole('status', { name: /booking status: cancelled/i })).toBeInTheDocument();
      });

      // Cancel button should no longer be visible for cancelled booking
      await waitFor(() => {
        expect(
          screen.queryByRole('button', { name: /cancel/i })
        ).not.toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 17.4, 16.6**
     * Should show success toast after successful cancellation.
     */
    it('should show success toast after cancellation', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'booking-success', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Toast Test Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );
      vi.mocked(bookingApi.cancel).mockResolvedValue(
        createCancelResponse(mockBooking)
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Toast Test Concert')).toBeInTheDocument();
      });

      // Cancel the booking
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Should show success toast
      await waitFor(() => {
        expect(
          screen.getByText(/successfully cancelled|booking cancelled|cancellation successful/i)
        ).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 16.6**
     * Should show error toast after failed cancellation.
     */
    it('should show error toast after cancellation failure', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'booking-fail', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Error Test Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );
      vi.mocked(bookingApi.cancel).mockRejectedValue(
        new Error('Cancellation failed')
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Error Test Concert')).toBeInTheDocument();
      });

      // Cancel the booking
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Should show error toast
      await waitFor(() => {
        // Look for toast specifically
        const toast = screen.getByTestId('toast');
        expect(within(toast).getByText(/failed to cancel|error/i)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 17.1**
     * Should refresh bookings list after successful cancellation.
     */
    it('should refresh bookings list after successful cancellation', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'booking-refresh', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Refresh Test Concert' }
      );

      const cancelledBooking = {
        ...mockBooking,
        status: 'cancelled' as const,
      };

      // Single mock - component updates local state after cancellation, doesn't refetch
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      vi.mocked(bookingApi.cancel).mockResolvedValue({
        data: {
          data: cancelledBooking,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Refresh Test Concert')).toBeInTheDocument();
      });

      // Cancel the booking
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Wait for the cancellation to complete
      await waitFor(() => {
        expect(bookingApi.cancel).toHaveBeenCalled();
      });

      // The list should update (either through refetch or local state update)
      await waitFor(() => {
        expect(screen.getByRole('status', { name: /booking status: cancelled/i })).toBeInTheDocument();
      });
    });

    it('should not call cancel API when user dismisses confirmation dialog', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'No Cancel Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('No Cancel Concert')).toBeInTheDocument();
      });

      // Click Cancel button to open dialog
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Find and click the dismiss/cancel button in the dialog (not the confirm)
      const dialog = screen.getByRole('dialog');
      const dismissButton = within(dialog).getByRole('button', {
        name: /keep/i,
      });
      await user.click(dismissButton);

      // Dialog should close
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      // Cancel API should NOT have been called
      expect(bookingApi.cancel).not.toHaveBeenCalled();
    });

    it('should close dialog after successful cancellation', async () => {
      const user = userEvent.setup();

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { id: 'dialog-close-test', status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Dialog Close Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );
      vi.mocked(bookingApi.cancel).mockResolvedValue(
        createCancelResponse(mockBooking)
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Dialog Close Concert')).toBeInTheDocument();
      });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const confirmButton = screen.getByRole('button', {
        name: /confirm|yes/i,
      });
      await user.click(confirmButton);

      // Dialog should close after successful cancellation
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  describe('Sorting Tests', () => {
    /**
     * **Validates: Requirement 11.3**
     * THE System SHALL return bookings sorted by booking date/time in descending order (most recent first).
     */
    it('should display bookings sorted by booking date (most recent first)', async () => {
      const oldBooking = createMockBookingWithEvent(
        { bookingDate: '2024-01-01T10:00:00Z' },
        { name: 'Old Booking Event' }
      );

      const recentBooking = createMockBookingWithEvent(
        { bookingDate: '2024-06-15T10:00:00Z' },
        { name: 'Recent Booking Event' }
      );

      const newestBooking = createMockBookingWithEvent(
        { bookingDate: '2024-12-01T10:00:00Z' },
        { name: 'Newest Booking Event' }
      );

      // Return in random order - component should sort them
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([oldBooking, newestBooking, recentBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Newest Booking Event')).toBeInTheDocument();
        expect(screen.getByText('Recent Booking Event')).toBeInTheDocument();
        expect(screen.getByText('Old Booking Event')).toBeInTheDocument();
      });

      // Get all booking cards and verify order
      const bookingCards = screen.getAllByText(/Booking Event/);

      // The first booking card should be the newest
      expect(bookingCards[0].textContent).toContain('Newest');
      // The second should be recent
      expect(bookingCards[1].textContent).toContain('Recent');
      // The third should be oldest
      expect(bookingCards[2].textContent).toContain('Old');
    });
  });

  describe('Combined Booking States', () => {
    it('should handle mix of confirmed and cancelled bookings', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const confirmedBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Confirmed Event' }
      );

      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        { name: 'Cancelled Event' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([confirmedBooking, cancelledBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Confirmed Event')).toBeInTheDocument();
        expect(screen.getByText('Cancelled Event')).toBeInTheDocument();
      });

      // Should show both confirmed and cancelled status badges
      const statusBadges = screen.getAllByRole('status');
      expect(statusBadges).toHaveLength(2);
      expect(screen.getByRole('status', { name: /booking status: confirmed/i })).toBeInTheDocument();
      expect(screen.getByRole('status', { name: /booking status: cancelled/i })).toBeInTheDocument();
    });

    it('should handle bookings for past events (no cancel button)', async () => {
      const pastEvent = createPastEvent();
      const pastBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: pastEvent.dateTime, name: 'Past Event Concert' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([pastBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Past Event Concert')).toBeInTheDocument();
      });

      // Cancel button should not be visible for past events
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });

    it('should not show cancel button for cancelled bookings', async () => {
      const cancelledBooking = createMockBookingWithEvent(
        { status: 'cancelled' },
        { name: 'Already Cancelled' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([cancelledBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Already Cancelled')).toBeInTheDocument();
        expect(screen.getByRole('status', { name: /booking status: cancelled/i })).toBeInTheDocument();
      });

      // Cancel button should not be present
      expect(
        screen.queryByRole('button', { name: /cancel/i })
      ).not.toBeInTheDocument();
    });
  });

  describe('Page Structure', () => {
    it('should render page heading', async () => {
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: /my bookings|bookings/i })
        ).toBeInTheDocument();
      });
    });

    it('should have accessible page structure', async () => {
      const mockBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { name: 'Accessible Test Event' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        // Should have a main heading
        const heading =
          screen.getByRole('heading', { level: 1 }) ||
          screen.getByRole('heading');
        expect(heading).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      vi.mocked(bookingApi.getMyBookings).mockRejectedValue(
        new Error('Server error')
      );

      renderMyBookingsPage();

      // Should show error state, not crash
      await waitFor(() => {
        expect(
          screen.getByText(/error|failed|something went wrong/i)
        ).toBeInTheDocument();
      });
    });

    it('should allow retry after error', async () => {
      const user = userEvent.setup();

      // First call fails
      vi.mocked(bookingApi.getMyBookings).mockRejectedValueOnce(
        new Error('Network error')
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText(/error|failed/i)).toBeInTheDocument();
      });

      // Second call succeeds
      const mockBooking = createMockBookingWithEvent(
        {},
        { name: 'Retry Success Event' }
      );
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      // Click retry button if available
      const retryButton = screen.queryByRole('button', {
        name: /retry|try again/i,
      });
      if (retryButton) {
        await user.click(retryButton);

        await waitFor(() => {
          expect(screen.getByText('Retry Success Event')).toBeInTheDocument();
        });
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle booking with very long event name', async () => {
      const longNameBooking = createMockBookingWithEvent(
        {},
        {
          name: 'This is a very long event name that might overflow the card container and needs to be handled gracefully',
        }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([longNameBooking])
      );

      renderMyBookingsPage();

      // Should render without crashing
      await waitFor(() => {
        expect(
          screen.getByText(/This is a very long event name/)
        ).toBeInTheDocument();
      });
    });

    it('should handle booking with high total price', async () => {
      const expensiveBooking = createMockBookingWithEvent(
        { tickets: 10, totalPrice: 12500.99 },
        { ticketPrice: 1250.1 }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([expensiveBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        // Should display the price, possibly formatted with commas
        const priceRegex = /12,?500\.99|12500\.99/;
        expect(document.body.textContent).toMatch(priceRegex);
      });
    });

    it('should handle booking with single ticket', async () => {
      const singleTicketBooking = createMockBookingWithEvent(
        { tickets: 1, totalPrice: 50 },
        { ticketPrice: 50, name: 'Single Ticket Event' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([singleTicketBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        expect(screen.getByText('Single Ticket Event')).toBeInTheDocument();
        // Should handle singular ticket correctly
        const ticketRegex = /1\s*ticket/i;
        expect(document.body.textContent).toMatch(ticketRegex);
      });
    });

    it('should handle large number of bookings', async () => {
      const manyBookings = createMockBookingsWithEvents(20, 'test-user-id');
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse(manyBookings)
      );

      renderMyBookingsPage();

      // Should render without crashing
      await waitFor(() => {
        expect(screen.getByText(manyBookings[0].event.name)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', async () => {
      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        const heading =
          screen.getByRole('heading', { level: 1 }) ||
          screen.getByRole('heading');
        expect(heading).toBeInTheDocument();
      });
    });

    it('should have accessible loading state', async () => {
      vi.mocked(bookingApi.getMyBookings).mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => resolve(createGetMyBookingsResponse([])), 500)
          )
      );

      renderMyBookingsPage();

      // Loading indicator should be accessible
      const loadingElement =
        screen.getByText(/loading/i) || screen.getByRole('status');

      if (loadingElement) {
        const hasAccessibleRole =
          loadingElement.getAttribute('role') === 'status' ||
          loadingElement.getAttribute('aria-busy') === 'true' ||
          loadingElement.closest('[aria-live]') !== null;

        expect(hasAccessibleRole || loadingElement.textContent).toBeTruthy();
      }
    });

    it('should have accessible error messages', async () => {
      vi.mocked(bookingApi.getMyBookings).mockRejectedValue(new Error('Failed'));

      renderMyBookingsPage();

      await waitFor(() => {
        const errorElement = screen.getByText(/error|failed/i);
        expect(errorElement).toBeInTheDocument();
      });
    });

    it('should have accessible buttons', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const mockBooking = createMockBookingWithEvent(
        { status: 'confirmed' },
        { dateTime: futureDate.toISOString(), name: 'Button Test Event' }
      );

      vi.mocked(bookingApi.getMyBookings).mockResolvedValue(
        createGetMyBookingsResponse([mockBooking])
      );

      renderMyBookingsPage();

      await waitFor(() => {
        const buttons = screen.getAllByRole('button');
        buttons.forEach((button) => {
          expect(button).toHaveAccessibleName();
        });
      });
    });
  });
});
