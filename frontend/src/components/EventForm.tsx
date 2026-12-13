import React, { useState, useCallback, useEffect } from 'react';
import type { Event, CreateEventDTO, UpdateEventDTO, EventCategory } from '@/types';

/**
 * Props for the EventForm component
 */
export interface EventFormProps {
  /** Existing event for edit mode (optional - creates new event if not provided) */
  event?: Event;
  /** Callback when form is submitted with form data */
  onSubmit: (data: CreateEventDTO | UpdateEventDTO) => Promise<void>;
  /** Callback when cancel button is clicked */
  onCancel?: () => void;
  /** Whether the form is in a loading state */
  loading?: boolean;
}

/**
 * Form data interface for internal state
 */
interface FormData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory | '';
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

/**
 * Validation errors interface
 */
interface FormErrors {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: string;
  seatsAvailable?: string;
  submit?: string;
}

/**
 * Available event categories
 */
const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

/**
 * Format ISO date string to datetime-local input format
 */
const formatDateTimeForInput = (isoString: string): string => {
  const date = new Date(isoString);
  // Format: YYYY-MM-DDTHH:mm
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

/**
 * EventForm component
 * Provides a form for creating or editing events
 *
 * **Validates: Requirements 18.2, 18.3**
 * - 18.2: Form to add new events with all required fields
 * - 18.3: Form to edit existing events, pre-populated with current values
 */
export function EventForm({
  event,
  onSubmit,
  onCancel,
  loading = false,
}: EventFormProps): React.ReactElement {
  const isEditMode = !!event;

  // Initialize form data
  const [formData, setFormData] = useState<FormData>(() => ({
    eventCode: event?.eventCode || '',
    name: event?.name || '',
    venue: event?.venue || '',
    category: event?.category || '',
    dateTime: event?.dateTime ? formatDateTimeForInput(event.dateTime) : '',
    ticketPrice: event?.ticketPrice !== undefined ? String(event.ticketPrice) : '',
    seatsAvailable: event?.seatsAvailable !== undefined ? String(event.seatsAvailable) : '',
  }));

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form data when event prop changes (for edit mode)
  useEffect(() => {
    if (event) {
      setFormData({
        eventCode: event.eventCode || '',
        name: event.name || '',
        venue: event.venue || '',
        category: event.category || '',
        dateTime: event.dateTime ? formatDateTimeForInput(event.dateTime) : '',
        ticketPrice: String(event.ticketPrice),
        seatsAvailable: String(event.seatsAvailable),
      });
    }
  }, [event]);

  /**
   * Validate the form data
   * Returns true if valid, false otherwise
   */
  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    // Event code validation
    if (!formData.eventCode.trim()) {
      newErrors.eventCode = 'Event code is required';
    }

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    // Venue validation
    if (!formData.venue.trim()) {
      newErrors.venue = 'Venue is required';
    }

    // Category validation
    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    // Date/time validation
    if (!formData.dateTime) {
      newErrors.dateTime = 'Date and time is required';
    }

    // Ticket price validation
    const price = parseFloat(formData.ticketPrice);
    if (formData.ticketPrice === '' || isNaN(price)) {
      newErrors.ticketPrice = 'Ticket price is required';
    } else if (price < 0) {
      newErrors.ticketPrice = 'Ticket price must be a positive number';
    }

    // Seats available validation
    const seats = parseFloat(formData.seatsAvailable);
    if (formData.seatsAvailable === '' || isNaN(seats)) {
      newErrors.seatsAvailable = 'Seats available is required';
    } else if (seats <= 0) {
      newErrors.seatsAvailable = 'Seats available must be a positive number';
    } else if (!Number.isInteger(seats)) {
      newErrors.seatsAvailable = 'Seats available must be a whole number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  /**
   * Handle form field changes
   */
  const handleChange = useCallback((
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear the error for this field when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }, [errors]);

  /**
   * Handle form submission
   */
  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, submit: undefined }));

    try {
      // Convert form data to DTO format
      const submitData: CreateEventDTO | UpdateEventDTO = {
        eventCode: formData.eventCode.trim(),
        name: formData.name.trim(),
        venue: formData.venue.trim(),
        category: formData.category as EventCategory,
        dateTime: new Date(formData.dateTime).toISOString(),
        ticketPrice: parseFloat(formData.ticketPrice),
        seatsAvailable: parseInt(formData.seatsAvailable, 10),
      };

      await onSubmit(submitData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setErrors((prev) => ({ ...prev, submit: errorMessage }));
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validate, onSubmit]);

  const isLoading = loading || isSubmitting;

  // Common input classes with touch-friendly sizing
  const inputClasses = `w-full px-3 py-3 sm:py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed text-base sm:text-sm`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* API Error Message */}
      {errors.submit && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm"
        >
          {errors.submit}
        </div>
      )}

      {/* Event Code */}
      <div>
        <label
          htmlFor="eventCode"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Event Code
        </label>
        <input
          type="text"
          id="eventCode"
          name="eventCode"
          value={formData.eventCode}
          onChange={handleChange}
          disabled={isLoading}
          required
          className={`${inputClasses} ${errors.eventCode ? 'border-red-500' : 'border-gray-300'}`}
          placeholder="e.g., ROCK-2024"
          aria-invalid={!!errors.eventCode}
          aria-describedby={errors.eventCode ? 'eventCode-error' : undefined}
        />
        {errors.eventCode && (
          <p
            id="eventCode-error"
            className="mt-1 text-sm text-red-600"
            role="alert"
          >
            {errors.eventCode}
          </p>
        )}
      </div>

      {/* Name */}
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          disabled={isLoading}
          required
          className={`${inputClasses} ${errors.name ? 'border-red-500' : 'border-gray-300'}`}
          placeholder="e.g., Rock Festival 2024"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'name-error' : undefined}
        />
        {errors.name && (
          <p
            id="name-error"
            className="mt-1 text-sm text-red-600"
            role="alert"
          >
            {errors.name}
          </p>
        )}
      </div>

      {/* Venue */}
      <div>
        <label
          htmlFor="venue"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Venue
        </label>
        <input
          type="text"
          id="venue"
          name="venue"
          value={formData.venue}
          onChange={handleChange}
          disabled={isLoading}
          required
          className={`${inputClasses} ${errors.venue ? 'border-red-500' : 'border-gray-300'}`}
          placeholder="e.g., Central Stadium"
          aria-invalid={!!errors.venue}
          aria-describedby={errors.venue ? 'venue-error' : undefined}
        />
        {errors.venue && (
          <p
            id="venue-error"
            className="mt-1 text-sm text-red-600"
            role="alert"
          >
            {errors.venue}
          </p>
        )}
      </div>

      {/* Category */}
      <div>
        <label
          htmlFor="category"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Category
        </label>
        <select
          id="category"
          name="category"
          value={formData.category}
          onChange={handleChange}
          disabled={isLoading}
          required
          className={`${inputClasses} ${errors.category ? 'border-red-500' : 'border-gray-300'}`}
          aria-invalid={!!errors.category}
          aria-describedby={errors.category ? 'category-error' : undefined}
        >
          <option value="">Select a category</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p
            id="category-error"
            className="mt-1 text-sm text-red-600"
            role="alert"
          >
            {errors.category}
          </p>
        )}
      </div>

      {/* Date/Time */}
      <div>
        <label
          htmlFor="dateTime"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Date and Time
        </label>
        <input
          type="datetime-local"
          id="dateTime"
          name="dateTime"
          value={formData.dateTime}
          onChange={handleChange}
          disabled={isLoading}
          required
          className={`${inputClasses} ${errors.dateTime ? 'border-red-500' : 'border-gray-300'}`}
          aria-invalid={!!errors.dateTime}
          aria-describedby={errors.dateTime ? 'dateTime-error' : undefined}
        />
        {errors.dateTime && (
          <p
            id="dateTime-error"
            className="mt-1 text-sm text-red-600"
            role="alert"
          >
            {errors.dateTime}
          </p>
        )}
      </div>

      {/* Price and Seats in a row on larger screens */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Ticket Price */}
        <div>
          <label
            htmlFor="ticketPrice"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Ticket Price ($)
          </label>
          <input
            type="number"
            id="ticketPrice"
            name="ticketPrice"
            value={formData.ticketPrice}
            onChange={handleChange}
            disabled={isLoading}
            required
            min="0"
            step="0.01"
            className={`${inputClasses} ${errors.ticketPrice ? 'border-red-500' : 'border-gray-300'}`}
            placeholder="e.g., 50.00"
            aria-invalid={!!errors.ticketPrice}
            aria-describedby={errors.ticketPrice ? 'ticketPrice-error' : undefined}
          />
          {errors.ticketPrice && (
            <p
              id="ticketPrice-error"
              className="mt-1 text-sm text-red-600"
              role="alert"
            >
              {errors.ticketPrice}
            </p>
          )}
        </div>

        {/* Seats Available */}
        <div>
          <label
            htmlFor="seatsAvailable"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Seats Available
          </label>
          <input
            type="number"
            id="seatsAvailable"
            name="seatsAvailable"
            value={formData.seatsAvailable}
            onChange={handleChange}
            disabled={isLoading}
            required
            min="1"
            step="1"
            className={`${inputClasses} ${errors.seatsAvailable ? 'border-red-500' : 'border-gray-300'}`}
            placeholder="e.g., 100"
            aria-invalid={!!errors.seatsAvailable}
            aria-describedby={errors.seatsAvailable ? 'seatsAvailable-error' : undefined}
          />
          {errors.seatsAvailable && (
            <p
              id="seatsAvailable-error"
              className="mt-1 text-sm text-red-600"
              role="alert"
            >
              {errors.seatsAvailable}
            </p>
          )}
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="w-full sm:w-auto px-4 py-3 sm:py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] sm:min-h-[44px]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className={`w-full sm:w-auto px-6 py-3 sm:py-2 rounded-lg font-medium transition-colors min-h-[48px] sm:min-h-[44px] ${
            isLoading
              ? 'bg-blue-400 text-white cursor-wait'
              : 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
          } disabled:opacity-50`}
        >
          {isLoading ? (
            <span className="flex items-center">
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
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
              Saving...
            </span>
          ) : isEditMode ? (
            'Update Event'
          ) : (
            'Create Event'
          )}
        </button>
      </div>
    </form>
  );
}

export default EventForm;
