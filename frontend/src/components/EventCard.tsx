import React from 'react';
import type { Event } from '@/types';

/**
 * Props for the EventCard component
 */
export interface EventCardProps {
  /** Event data to display */
  event: Event;
  /** Callback when Book button is clicked */
  onBook?: (event: Event) => void;
  /** Whether the current user is an admin */
  isAdmin?: boolean;
  /** Callback when Edit button is clicked (admin only) */
  onEdit?: (event: Event) => void;
  /** Callback when Delete button is clicked (admin only) */
  onDelete?: (event: Event) => void;
  /** Callback when Add Seats button is clicked (admin only) */
  onAddSeats?: (event: Event) => void;
}

/**
 * Format a date string to a human-readable format
 */
const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Format a price as currency
 */
const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
};

/**
 * Format seats available with number formatting for large numbers
 */
const formatSeats = (seats: number): string => {
  return new Intl.NumberFormat('en-US').format(seats);
};

/**
 * Check if an event date has passed
 */
const isEventPast = (dateString: string): boolean => {
  return new Date(dateString) < new Date();
};

/**
 * Get category display color classes
 */
const getCategoryClasses = (category: string): string => {
  const categoryColors: Record<string, string> = {
    concert: 'bg-purple-100 text-purple-800',
    conference: 'bg-blue-100 text-blue-800',
    sports: 'bg-green-100 text-green-800',
    theatre: 'bg-amber-100 text-amber-800',
  };
  return categoryColors[category] || 'bg-gray-100 text-gray-800';
};

/**
 * EventCard component
 * Displays event information with booking and admin actions
 *
 * **Validates: Requirements 14.2, 14.3, 14.4**
 * - 14.2: Display event name, venue, category, date/time, ticket price, seats available
 * - 14.3: Visual indication when event is sold out
 * - 14.4: Responsive design for mobile, tablet, desktop
 */
export function EventCard({
  event,
  onBook,
  isAdmin = false,
  onEdit,
  onDelete,
  onAddSeats,
}: EventCardProps): React.ReactElement {
  const isSoldOut = event.seatsAvailable === 0;
  const isPastEvent = isEventPast(event.dateTime);
  const isBookingDisabled = isSoldOut || isPastEvent;

  const handleBookClick = () => {
    if (onBook && !isBookingDisabled) {
      onBook(event);
    }
  };

  const handleEditClick = () => {
    if (onEdit) {
      onEdit(event);
    }
  };

  const handleDeleteClick = () => {
    if (onDelete) {
      onDelete(event);
    }
  };

  const handleAddSeatsClick = () => {
    if (onAddSeats) {
      onAddSeats(event);
    }
  };

  const getBookButtonText = (): string => {
    if (isPastEvent) return 'Event Ended';
    if (isSoldOut) return 'Sold Out';
    return 'Book Now';
  };

  return (
    <div
      data-testid="event-card"
      className="bg-white rounded-lg shadow-md p-4 sm:p-6 hover:shadow-lg transition-shadow flex flex-col h-full"
    >
      {/* Header: Event Name and Sold Out Badge */}
      <div className="flex justify-between items-start gap-2 mb-3">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 line-clamp-2 flex-1">
          {event.name}
        </h2>
        {isSoldOut && (
          <span
            className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs sm:text-sm font-medium flex-shrink-0"
            role="status"
            aria-label="Sold out"
          >
            Sold Out
          </span>
        )}
      </div>

      {/* Category Badge */}
      <div className="mb-3">
        <span
          className={`inline-block px-2 py-1 rounded text-xs sm:text-sm font-medium capitalize ${getCategoryClasses(event.category)}`}
        >
          {event.category}
        </span>
      </div>

      {/* Venue with Icon */}
      <div className="flex items-start text-gray-600 mb-2">
        <svg
          className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0 mt-0.5"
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
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
        <span className="text-sm sm:text-base line-clamp-1">{event.venue}</span>
      </div>

      {/* Date/Time with Icon */}
      <div className="flex items-start text-gray-600 mb-4">
        <svg
          className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0 mt-0.5"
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
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span className="text-xs sm:text-sm">{formatDate(event.dateTime)}</span>
      </div>

      {/* Spacer to push price/seats to bottom */}
      <div className="flex-grow" />

      {/* Price and Seats Available */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-2 mt-auto pt-4 border-t border-gray-200">
        <div>
          <span className="text-xl sm:text-2xl font-bold text-gray-900">
            {formatPrice(event.ticketPrice)}
          </span>
          <span className="text-gray-500 text-xs sm:text-sm ml-1">per ticket</span>
        </div>
        <div className="text-left xs:text-right">
          <span className="text-base sm:text-lg font-semibold text-gray-700">
            {formatSeats(event.seatsAvailable)}
          </span>
          <span className="text-gray-500 text-xs sm:text-sm ml-1">seats</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-4 space-y-2">
        {/* Book Button - Full width on mobile */}
        {onBook && (
          <button
            onClick={handleBookClick}
            disabled={isBookingDisabled}
            className={`w-full px-4 py-3 sm:py-2 rounded-lg font-medium transition-colors min-h-[44px] text-sm sm:text-base ${
              isBookingDisabled
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
            }`}
            aria-disabled={isBookingDisabled}
          >
            {getBookButtonText()}
          </button>
        )}

        {/* Admin Controls - Row on larger screens, can wrap on mobile */}
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            {/* Edit Button */}
            {onEdit && (
              <button
                onClick={handleEditClick}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 p-3 sm:p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 active:bg-gray-300 transition-colors min-h-[44px] min-w-[44px]"
                aria-label="Edit event"
                title="Edit event"
              >
                <svg
                  className="w-5 h-5"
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
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                <span className="sm:hidden">Edit</span>
              </button>
            )}

            {/* Delete Button */}
            {onDelete && (
              <button
                onClick={handleDeleteClick}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 p-3 sm:p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 active:bg-red-200 transition-colors min-h-[44px] min-w-[44px]"
                aria-label="Delete event"
                title="Delete event"
              >
                <svg
                  className="w-5 h-5"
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
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                <span className="sm:hidden">Delete</span>
              </button>
            )}

            {/* Add Seats Button */}
            {onAddSeats && (
              <button
                onClick={handleAddSeatsClick}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-3 sm:py-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 active:bg-green-200 transition-colors font-medium text-sm min-h-[44px]"
                aria-label="Add seats"
                title="Add seats"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span className="whitespace-nowrap">Add Seats</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default EventCard;
