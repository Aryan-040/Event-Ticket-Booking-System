import React, { useState } from 'react';
import type { BookingWithEvent } from '@/types';
import { downloadTicket } from '@/utils/ticketDownload';

/**
 * Props for the BookingCard component
 */
export interface BookingCardProps {
  /** Booking data with event details */
  booking: BookingWithEvent;
  /** Callback when Cancel button is clicked */
  onCancel?: (booking: BookingWithEvent) => void;
}

/**
 * Format a date string to a human-readable date/time format
 */
const formatDateTime = (dateString: string): string => {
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
 * Format a date string to a readable date format (without time)
 */
const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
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
 * BookingCard component
 * Displays booking information with optional cancel action
 *
 * **Validates: Requirements 17.2, 17.3, 14.4**
 * - 17.2: Display event name, date/time, tickets, total price, booking date, status
 * - 17.3: Cancel button on bookings that can be cancelled (confirmed + future event)
 * - 14.4: Responsive design for mobile, tablet, desktop
 */
export function BookingCard({
  booking,
  onCancel,
}: BookingCardProps): React.ReactElement {
  const { event } = booking;
  const isPastEvent = isEventPast(event.dateTime);
  const isConfirmed = booking.status === 'confirmed';
  const canCancel = isConfirmed && !isPastEvent && onCancel;
  const [downloading, setDownloading] = useState(false);

  const handleCancelClick = () => {
    if (canCancel && onCancel) {
      onCancel(booking);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadTicket(booking);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      data-testid="booking-card"
      className="bg-white rounded-lg shadow-md p-4 sm:p-6 hover:shadow-lg transition-shadow flex flex-col h-full"
    >
      {/* Header: Event Name and Status Badge */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-3">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-900 line-clamp-2 order-2 sm:order-1">
          {event.name}
        </h3>
        <span
          className={`self-start px-3 py-1 rounded-full text-xs sm:text-sm font-medium flex-shrink-0 order-1 sm:order-2 ${
            isConfirmed
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
          }`}
          role="status"
          aria-label={`Booking status: ${booking.status}`}
        >
          {isConfirmed ? 'Confirmed' : 'Cancelled'}
        </span>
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

      {/* Event Date/Time with Icon */}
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
        <span className="text-xs sm:text-sm">{formatDateTime(event.dateTime)}</span>
      </div>

      {/* Spacer */}
      <div className="flex-grow" />

      {/* Tickets and Total Price */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-2 mt-auto pt-4 border-t border-gray-200">
        <div className="flex items-center">
          <svg
            className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-gray-500 flex-shrink-0"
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
          <span className="text-sm sm:text-base text-gray-700 font-medium">
            {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
          </span>
        </div>
        <div>
          <span className="text-lg sm:text-xl font-bold text-gray-900">
            {formatPrice(booking.totalPrice)}
          </span>
        </div>
      </div>

      {/* Booking Date */}
      <div className="mt-3 text-xs sm:text-sm text-gray-500">
        Booked on {formatDate(booking.bookingDate)}
      </div>

      {/* Download Ticket Button — available for all confirmed bookings */}
      {isConfirmed && (
        <div className="mt-4">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full px-4 py-3 sm:py-2 rounded-lg font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 active:bg-indigo-200 transition-colors border border-indigo-200 min-h-[44px] text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            aria-label="Download ticket"
          >
            {downloading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating…
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Ticket
              </>
            )}
          </button>
        </div>
      )}

      {/* Cancel Button */}
      {canCancel && (
        <div className="mt-4">
          <button
            onClick={handleCancelClick}
            className="w-full px-4 py-3 sm:py-2 rounded-lg font-medium text-red-600 bg-red-50 hover:bg-red-100 active:bg-red-200 transition-colors border border-red-200 min-h-[44px] text-sm sm:text-base"
            aria-label="Cancel booking"
          >
            Cancel Booking
          </button>
        </div>
      )}
    </div>
  );
}

export default BookingCard;
