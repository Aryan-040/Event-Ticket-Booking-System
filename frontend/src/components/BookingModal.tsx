import React, { useState, useEffect, useCallback } from 'react';
import type { Event } from '@/types';

/**
 * Props for the BookingModal component
 */
export interface BookingModalProps {
  /** Event data to display */
  event: Event;
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when booking is confirmed with ticket count */
  onConfirm: (tickets: number) => Promise<void>;
  /** Callback when modal is closed/cancelled */
  onClose: () => void;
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
 * BookingModal component
 * Displays a modal dialog for selecting number of tickets and confirming booking
 *
 * **Validates: Requirements 16.2, 14.4**
 * - 16.2: Show dialog/modal to select number of tickets
 * - 14.4: Responsive design for mobile, tablet, desktop
 */
export function BookingModal({
  event,
  isOpen,
  onConfirm,
  onClose,
}: BookingModalProps): React.ReactElement | null {
  const [tickets, setTickets] = useState(1);
  const [inputValue, setInputValue] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setTickets(1);
      setInputValue('1');
      setLoading(false);
      setError(null);
    }
  }, [isOpen]);

  // Handle Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const totalPrice = event.ticketPrice * tickets;

  const handleConfirm = useCallback(async () => {
    // Validate current input value before submitting
    const currentValue = parseInt(inputValue, 10);
    const ticketCount = isNaN(currentValue) || currentValue < 1 ? 1 : Math.min(currentValue, event.seatsAvailable);
    
    if (ticketCount < 1 || ticketCount > event.seatsAvailable) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onConfirm(ticketCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setLoading(false);
    }
  }, [inputValue, event.seatsAvailable, onConfirm]);

  const handleTicketChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    setInputValue(rawValue);
    
    // Update the actual ticket count for price calculation
    const value = parseInt(rawValue, 10);
    if (!isNaN(value) && value >= 1) {
      setTickets(Math.min(value, event.seatsAvailable));
    }
  }, [event.seatsAvailable]);

  const handleTicketBlur = useCallback(() => {
    const value = parseInt(inputValue, 10);
    if (isNaN(value) || value < 1) {
      setTickets(1);
      setInputValue('1');
    } else if (value > event.seatsAvailable) {
      setTickets(event.seatsAvailable);
      setInputValue(String(event.seatsAvailable));
    } else {
      setTickets(value);
      setInputValue(String(value));
    }
  }, [inputValue, event.seatsAvailable]);

  const handleIncrement = useCallback(() => {
    const newValue = Math.min(tickets + 1, event.seatsAvailable);
    setTickets(newValue);
    setInputValue(String(newValue));
  }, [tickets, event.seatsAvailable]);

  const handleDecrement = useCallback(() => {
    const newValue = Math.max(tickets - 1, 1);
    setTickets(newValue);
    setInputValue(String(newValue));
  }, [tickets]);

  const handleBackdropClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Only close if clicking directly on backdrop
    if (e.target === e.currentTarget) {
      onClose();
    }
  }, [onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4"
      onClick={handleBackdropClick}
      data-testid="modal-backdrop"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="bg-white sm:rounded-lg shadow-xl max-w-md w-full sm:mx-4 overflow-hidden rounded-t-2xl sm:rounded-t-lg max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-blue-600 text-white px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0">
          <h2
            id="booking-modal-title"
            className="text-lg sm:text-xl font-bold line-clamp-1 pr-4"
          >
            {event.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-blue-500 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2"
            aria-label="Close modal"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Body - Scrollable */}
        <div className="px-4 sm:px-6 py-4 overflow-y-auto flex-1">
          {/* Event Details */}
          <div className="space-y-2 mb-6">
            {/* Venue */}
            <div className="flex items-start text-gray-600">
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
              <span className="text-sm sm:text-base">{event.venue}</span>
            </div>

            {/* Date/Time */}
            <div className="flex items-start text-gray-600">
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

            {/* Price per ticket */}
            <div className="flex items-center text-gray-600">
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0"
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
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-sm sm:text-base">
                {formatPrice(event.ticketPrice)} per ticket
              </span>
            </div>

            {/* Available seats */}
            <div className="flex items-center text-gray-600">
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0"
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
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span className="text-sm sm:text-base">
                {event.seatsAvailable} seats available
              </span>
            </div>
          </div>

          {/* Ticket Selection */}
          <div className="mb-6">
            <label
              htmlFor="ticket-count"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Number of Tickets
            </label>
            <div className="flex items-center justify-center">
              {/* Decrement Button */}
              <button
                type="button"
                onClick={handleDecrement}
                disabled={tickets <= 1 || loading}
                className={`p-3 sm:p-2 rounded-l-lg border border-r-0 border-gray-300 min-h-[48px] min-w-[48px] sm:min-h-0 sm:min-w-0 flex items-center justify-center ${
                  tickets <= 1 || loading
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 active:bg-gray-200'
                }`}
                aria-label="Decrease ticket count"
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
                    d="M20 12H4"
                  />
                </svg>
              </button>

              {/* Input */}
              <input
                type="number"
                id="ticket-count"
                name="tickets"
                value={inputValue}
                onChange={handleTicketChange}
                onBlur={handleTicketBlur}
                min={1}
                max={event.seatsAvailable}
                disabled={loading}
                className="w-20 sm:w-16 text-center text-lg border-t border-b border-gray-300 py-3 sm:py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                aria-label="Number of tickets"
              />

              {/* Increment Button */}
              <button
                type="button"
                onClick={handleIncrement}
                disabled={tickets >= event.seatsAvailable || loading}
                className={`p-3 sm:p-2 rounded-r-lg border border-l-0 border-gray-300 min-h-[48px] min-w-[48px] sm:min-h-0 sm:min-w-0 flex items-center justify-center ${
                  tickets >= event.seatsAvailable || loading
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 active:bg-gray-200'
                }`}
                aria-label="Increase ticket count"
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
              </button>
            </div>
          </div>

          {/* Total Price */}
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 text-sm sm:text-base">Total</span>
              <span className="text-xl sm:text-2xl font-bold text-gray-900">
                {event.ticketPrice === 0 ? 'Free' : formatPrice(totalPrice)}
              </span>
            </div>
            <div className="text-xs sm:text-sm text-gray-500 mt-1">
              {tickets} ticket{tickets !== 1 ? 's' : ''} × {formatPrice(event.ticketPrice)}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="bg-gray-50 px-4 sm:px-6 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-gray-200 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-full sm:w-auto px-4 py-3 sm:py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors disabled:opacity-50 min-h-[48px] sm:min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading || tickets < 1}
            className={`w-full sm:w-auto px-6 py-3 sm:py-2 rounded-lg font-medium transition-colors min-h-[48px] sm:min-h-[44px] ${
              loading
                ? 'bg-blue-400 text-white cursor-wait'
                : 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
            } disabled:opacity-50`}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                Booking...
              </span>
            ) : (
              'Confirm Booking'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookingModal;
