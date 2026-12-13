import React, { useState, useEffect, useCallback } from 'react';
import { EventCard } from '@/components/EventCard';
import { SearchFilters, EventSearchParams } from '@/components/SearchFilters';
import { BookingModal } from '@/components/BookingModal';
import { Toast, ToastType } from '@/components/Toast';
import { eventApi, Event } from '@/services/eventApi';
import { bookingApi } from '@/services/bookingApi';

/**
 * Toast notification state
 */
interface ToastState {
  message: string;
  type: ToastType;
}

/**
 * Loading spinner component for consistent loading states
 */
function LoadingSpinner(): React.ReactElement {
  return (
    <div 
      className="flex justify-center items-center py-12"
      role="status"
      aria-label="Loading"
      data-testid="loading-spinner"
    >
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      <span className="sr-only">Loading events...</span>
    </div>
  );
}

/**
 * Error message component with retry functionality
 */
interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

function ErrorMessage({ message, onRetry }: ErrorMessageProps): React.ReactElement {
  return (
    <div 
      className="text-center py-12"
      role="alert"
      aria-live="polite"
    >
      <div className="text-red-500 text-lg mb-4">
        <svg 
          className="w-12 h-12 mx-auto mb-4" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
          />
        </svg>
        {message}
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

/**
 * Empty state component when no events are found
 */
function EmptyState(): React.ReactElement {
  return (
    <div className="text-center py-12 text-gray-500">
      <svg 
        className="w-16 h-16 mx-auto mb-4 text-gray-300" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" 
        />
      </svg>
      <p className="text-lg font-medium">No events found</p>
      <p className="text-sm mt-1">Try adjusting your filters or check back later.</p>
    </div>
  );
}

/**
 * Available event categories for filter dropdown
 */
const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

/**
 * Check if any filter has a value
 */
function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.entries(filters).some(([_, value]) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim() !== '';
    if (typeof value === 'number') return true;
    return Boolean(value);
  });
}

/**
 * Extract error message from API error response
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'object' && error !== null) {
    const apiError = error as { response?: { data?: { error?: { message?: string } } } };
    if (apiError.response?.data?.error?.message) {
      return apiError.response.data.error.message;
    }
  }
  return 'An unexpected error occurred';
}

/**
 * DashboardPage Component
 * 
 * Main dashboard displaying upcoming events with search, filter, and booking functionality.
 * 
 * **Validates: Requirements 14.1, 14.4, 15.3, 16.5, 16.6**
 * - 14.1: Display all upcoming events on the dashboard
 * - 14.4: Responsive design for mobile, tablet, and desktop
 * - 15.3: Update displayed events when filters change (without page reload)
 * - 16.5: Show success message and update seats display when booking succeeds
 * - 16.6: Display error message from API when booking fails
 */
export function DashboardPage(): React.ReactElement {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EventSearchParams>({});
  
  // Booking modal state
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  
  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);

  /**
   * Fetch events based on current filters
   * Uses getAll when no filters, search when filters are applied
   */
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const hasFilters = hasActiveFilters(filters);
      const response = hasFilters 
        ? await eventApi.search(filters)
        : await eventApi.getAll();
      
      setEvents(response.data.data);
    } catch (err) {
      console.error('Failed to load events:', err);
      setError('Failed to load events. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  /**
   * Fetch events on mount and when filters change
   * **Validates: Requirement 15.3** - Real-time filter updates without page reload
   */
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  /**
   * Handle book button click - opens booking modal
   * **Validates: Requirement 16.1** - Display "Book" button on each event card
   */
  const handleBook = useCallback((event: Event) => {
    setSelectedEvent(event);
    setBookingModalOpen(true);
  }, []);

  /**
   * Handle booking modal close
   */
  const handleCloseModal = useCallback(() => {
    setBookingModalOpen(false);
    setSelectedEvent(null);
  }, []);

  /**
   * Handle booking confirmation
   * 
   * **Validates: Requirements 16.5, 16.6**
   * - 16.5: Show success message and update seats available display
   * - 16.6: Display error message from API when booking fails
   */
  const handleConfirmBooking = useCallback(async (tickets: number) => {
    if (!selectedEvent) return;

    try {
      await bookingApi.book(selectedEvent.id, tickets);
      
      // Close modal on success (Requirement 16.5)
      setBookingModalOpen(false);
      setSelectedEvent(null);
      
      // Show success toast (Requirement 16.5)
      setToast({
        message: `Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${selectedEvent.name}!`,
        type: 'success',
      });
      
      // Refresh events to update seats available display (Requirement 16.5)
      await fetchEvents();
      
    } catch (err) {
      // Extract and throw error for modal to display (Requirement 16.6)
      // The modal keeps open so user can retry
      const errorMessage = getErrorMessage(err);
      throw new Error(errorMessage);
    }
  }, [selectedEvent, fetchEvents]);

  /**
   * Handle toast close
   */
  const handleCloseToast = useCallback(() => {
    setToast(null);
  }, []);

  /**
   * Handle filter changes from SearchFilters component
   * **Validates: Requirement 15.3** - Updates displayed events without page reload
   */
  const handleFiltersChange = useCallback((newFilters: EventSearchParams) => {
    setFilters(newFilters);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
        Upcoming Events
      </h1>

      {/* Search and Filter Controls - Requirement 15.3 */}
      <SearchFilters 
        filters={filters} 
        onChange={handleFiltersChange}
        categories={EVENT_CATEGORIES}
      />

      {/* Loading State */}
      {loading && <LoadingSpinner />}

      {/* Error State */}
      {error && !loading && (
        <ErrorMessage message={error} onRetry={fetchEvents} />
      )}

      {/* Events Grid - Responsive Layout (Requirement 14.4)
          1 column on mobile, 2 on tablet (md:), 3 on desktop (lg:) */}
      {!loading && !error && events.length > 0 && (
        <div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6"
          data-testid="events-grid"
        >
          {events.map((event) => (
            <EventCard 
              key={event.id} 
              event={event} 
              onBook={handleBook}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && events.length === 0 && <EmptyState />}

      {/* Booking Modal - Requirements 16.2, 16.5, 16.6 */}
      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          isOpen={bookingModalOpen}
          onConfirm={handleConfirmBooking}
          onClose={handleCloseModal}
        />
      )}

      {/* Toast Notifications - Requirements 16.5, 16.6 */}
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

export default DashboardPage;
