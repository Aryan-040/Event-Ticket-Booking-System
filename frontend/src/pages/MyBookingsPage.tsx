import React, { useState, useEffect, useCallback } from 'react';
import { bookingApi } from '@/services/bookingApi';
import { BookingCard } from '@/components/BookingCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Toast } from '@/components/Toast';
import type { BookingWithEvent } from '@/types';

/**
 * Toast state for displaying notifications
 */
interface ToastState {
  message: string;
  type: 'success' | 'error';
}

/**
 * MyBookingsPage - Display user's bookings with cancellation functionality
 *
 * **Validates: Requirements 17.1, 17.4, 17.5**
 * - 17.1: Display list of user's bookings
 * - 17.4: Confirmation dialog before cancellation
 * - 17.5: Update booking status display to "cancelled"
 */
export function MyBookingsPage(): React.ReactElement {
  // State for bookings list
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for cancellation flow
  const [cancelBooking, setCancelBooking] = useState<BookingWithEvent | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  /**
   * Fetch user's bookings from API
   * Sorts by booking date descending (most recent first)
   */
  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await bookingApi.getMyBookings();
      // Sort by booking date descending (most recent first) - Requirement 11.3
      const bookingsData = response.data.data;
      const sortedBookings = [...bookingsData].sort((a, b) => {
        return new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime();
      });
      setBookings(sortedBookings);
    } catch (err) {
      setError('Failed to load bookings. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch bookings on mount
  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  /**
   * Handle Cancel button click on a booking card
   * Opens confirmation dialog
   */
  const handleCancelClick = useCallback((booking: BookingWithEvent) => {
    setCancelBooking(booking);
  }, []);

  /**
   * Handle confirm cancellation from dialog
   * Calls API, updates state, shows toast
   */
  const handleConfirmCancel = useCallback(async () => {
    if (!cancelBooking) return;

    try {
      await bookingApi.cancel(cancelBooking.id);
      
      // Update local state to show cancelled status immediately
      setBookings((prevBookings) =>
        prevBookings.map((booking) =>
          booking.id === cancelBooking.id
            ? { ...booking, status: 'cancelled' as const }
            : booking
        )
      );

      setToast({
        message: 'Booking cancelled successfully',
        type: 'success',
      });

      // Clear the cancel booking state to close dialog
      setCancelBooking(null);
    } catch (err) {
      setToast({
        message: 'Failed to cancel booking. Please try again.',
        type: 'error',
      });
    }
  }, [cancelBooking]);

  /**
   * Handle dismissing the confirmation dialog
   */
  const handleCancelDialog = useCallback(() => {
    setCancelBooking(null);
  }, []);

  /**
   * Handle closing the toast notification
   */
  const handleCloseToast = useCallback(() => {
    setToast(null);
  }, []);

  /**
   * Handle retry after error
   */
  const handleRetry = useCallback(() => {
    fetchBookings();
  }, [fetchBookings]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">My Bookings</h1>

      {/* Loading State */}
      {loading && (
        <div
          className="flex justify-center items-center py-12"
          role="status"
          aria-label="Loading bookings"
        >
          <div className="flex flex-col items-center">
            <svg
              className="animate-spin h-10 w-10 text-blue-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
              data-testid="loading-spinner"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span className="mt-2 text-gray-600">Loading bookings...</span>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div
          className="bg-red-50 border border-red-200 rounded-lg p-6 text-center"
          role="alert"
        >
          <svg
            className="mx-auto h-10 w-10 text-red-500 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <button
            onClick={handleRetry}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 active:bg-red-800 transition-colors min-h-[44px]"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && bookings.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <svg
            className="mx-auto h-12 w-12 text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
            />
          </svg>
          <p className="text-gray-500 text-lg">No bookings yet</p>
          <p className="text-gray-400 text-sm mt-2">
            Your booked events will appear here
          </p>
        </div>
      )}

      {/* Bookings List */}
      {!loading && !error && bookings.length > 0 && (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancelClick}
            />
          ))}
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!cancelBooking}
        message="Are you sure you want to cancel this booking? This action cannot be undone."
        confirmText="Yes, Cancel Booking"
        cancelText="Keep Booking"
        variant="danger"
        onConfirm={handleConfirmCancel}
        onCancel={handleCancelDialog}
      />

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={handleCloseToast}
        />
      )}
    </div>
  );
}

export default MyBookingsPage;
