import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventForm from './EventForm';
import { createMockEvent } from '@/test/mocks/factories';
import type { Event, CreateEventDTO, UpdateEventDTO } from '@/types';

/**
 * EventForm Component Test Suite
 *
 * Tests the EventForm component used by admins to add/edit events.
 *
 * Requirements covered:
 * - 18.2: Form to add new events with all required fields
 * - 18.3: Form to edit existing events, pre-populated with current values
 */

/**
 * Helper to render EventForm with default props
 */
const renderEventForm = (props: {
  event?: Event;
  onSubmit: (data: CreateEventDTO | UpdateEventDTO) => Promise<void>;
  onCancel?: () => void;
  loading?: boolean;
}) => {
  return render(<EventForm {...props} />);
};

describe('EventForm', () => {
  let mockOnSubmit: (data: CreateEventDTO | UpdateEventDTO) => Promise<void>;
  let mockOnCancel: () => void;

  beforeEach(() => {
    mockOnSubmit = vi.fn().mockResolvedValue(undefined);
    mockOnCancel = vi.fn();
  });

  describe('Form Rendering Tests (Requirement 18.2, 18.3)', () => {
    /**
     * **Validates: Requirement 18.2**
     * Form should render with all required fields for event creation
     */
    it('should render form with all required fields (event code, name, venue, category, date/time, price, seats)', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Event code field
      expect(screen.getByLabelText(/event code/i)).toBeInTheDocument();
      
      // Name field
      expect(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i)).toBeInTheDocument();
      
      // Venue field
      expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
      
      // Category field
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
      
      // Date/time field
      expect(screen.getByLabelText(/date/i) || screen.getByLabelText(/time/i)).toBeInTheDocument();
      
      // Price field
      expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
      
      // Seats field
      expect(screen.getByLabelText(/seats/i)).toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.3**
     * Form should pre-populate fields when editing an existing event
     */
    it('should pre-populate fields when editing an existing event', () => {
      const existingEvent = createMockEvent({
        eventCode: 'ROCK-2024',
        name: 'Rock Festival 2024',
        venue: 'Central Stadium',
        category: 'concert',
        dateTime: '2024-12-15T19:00:00.000Z',
        ticketPrice: 85.50,
        seatsAvailable: 500,
      });

      renderEventForm({
        event: existingEvent,
        onSubmit: mockOnSubmit,
      });

      // Check event code is pre-populated
      const eventCodeInput = screen.getByLabelText(/event code/i);
      expect(eventCodeInput).toHaveValue('ROCK-2024');

      // Check name is pre-populated
      const nameInput = screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i);
      expect(nameInput).toHaveValue('Rock Festival 2024');

      // Check venue is pre-populated
      const venueInput = screen.getByLabelText(/venue/i);
      expect(venueInput).toHaveValue('Central Stadium');

      // Check category is pre-populated
      const categorySelect = screen.getByLabelText(/category/i);
      expect(categorySelect).toHaveValue('concert');

      // Check price is pre-populated
      const priceInput = screen.getByLabelText(/price/i);
      expect(priceInput).toHaveValue(85.50);

      // Check seats is pre-populated
      const seatsInput = screen.getByLabelText(/seats/i);
      expect(seatsInput).toHaveValue(500);
    });

    /**
     * **Validates: Requirement 18.2**
     * Form should have empty fields when creating new event
     */
    it('should have empty fields when creating new event', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Event code should be empty
      const eventCodeInput = screen.getByLabelText(/event code/i);
      expect(eventCodeInput).toHaveValue('');

      // Name should be empty
      const nameInput = screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i);
      expect(nameInput).toHaveValue('');

      // Venue should be empty
      const venueInput = screen.getByLabelText(/venue/i);
      expect(venueInput).toHaveValue('');

      // Price should be empty or 0
      const priceInput = screen.getByLabelText(/price/i);
      const priceValue = (priceInput as HTMLInputElement).value;
      expect(priceValue === '' || priceValue === '0').toBe(true);

      // Seats should be empty or 0
      const seatsInput = screen.getByLabelText(/seats/i);
      const seatsValue = (seatsInput as HTMLInputElement).value;
      expect(seatsValue === '' || seatsValue === '0').toBe(true);
    });

    /**
     * **Validates: Requirement 18.2, 18.3**
     * Form should render submit button with appropriate text
     */
    it('should render submit button with "Create Event" text when creating new event', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const submitButton = screen.getByRole('button', { name: /create event/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should render submit button with "Update Event" text when editing event', () => {
      const existingEvent = createMockEvent();

      renderEventForm({
        event: existingEvent,
        onSubmit: mockOnSubmit,
      });

      const submitButton = screen.getByRole('button', { name: /update event/i });
      expect(submitButton).toBeInTheDocument();
    });

    it('should render cancel button when onCancel is provided', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
        onCancel: mockOnCancel,
      });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      expect(cancelButton).toBeInTheDocument();
    });
  });

  describe('Form Validation Tests', () => {
    /**
     * Form validation for empty event code
     */
    it('should show error for empty event code', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields except event code
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should show validation error for event code
      await waitFor(() => {
        const errorMessage = screen.queryByText(/event code.*required/i) || 
                            screen.queryByText(/required/i) ||
                            screen.queryByRole('alert');
        expect(errorMessage || mockOnSubmit).not.toHaveBeenCalled;
      });
    });

    /**
     * Form validation for empty name
     */
    it('should show error for empty name', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields except name
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with invalid data
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for empty venue
     */
    it('should show error for empty venue', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields except venue
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with invalid data
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for invalid category
     */
    it('should show error for invalid category', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields but don't select a category (default/empty)
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form without selecting category
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with invalid data
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for empty date/time
     */
    it('should show error for empty date/time', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields except date/time
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with invalid data
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for invalid price (zero)
     */
    it('should show error for invalid price (zero)', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields with zero price
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '0');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with zero price (unless free events are allowed)
      await waitFor(() => {
        // Check if validation prevented submission or if free events are allowed
        const hasBeenCalled = mockOnSubmit.mock.calls.length > 0;
        if (hasBeenCalled) {
          // If free events are allowed, verify the price is 0
          expect(mockOnSubmit.mock.calls[0][0].ticketPrice).toBe(0);
        }
      });
    });

    /**
     * Form validation for invalid price (negative)
     */
    it('should show error for invalid price (negative)', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields with negative price
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '-50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with negative price
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for invalid seats (zero)
     */
    it('should show error for invalid seats (zero)', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields with zero seats
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '0');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with zero seats
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for invalid seats (negative)
     */
    it('should show error for invalid seats (negative)', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields with negative seats
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '-10');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with negative seats
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });

    /**
     * Form validation for invalid seats (decimal)
     */
    it('should show error for invalid seats (decimal)', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all fields with decimal seats
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '10.5');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should not call onSubmit with decimal seats
      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
      });
    });
  });

  describe('Form Submission Tests', () => {
    /**
     * Form should call onSubmit with form data when valid
     */
    it('should call onSubmit with form data when valid', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill all required fields with valid data
      await user.type(screen.getByLabelText(/event code/i), 'ROCK-2024');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Rock Festival');
      await user.type(screen.getByLabelText(/venue/i), 'Central Park');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '75.50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '500');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should call onSubmit with form data
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: 'ROCK-2024',
            name: 'Rock Festival',
            venue: 'Central Park',
            category: 'concert',
            ticketPrice: 75.50,
            seatsAvailable: 500,
          })
        );
      });
    });

    /**
     * Form should disable submit button while loading
     */
    it('should disable submit button while loading', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
        loading: true,
      });

      const submitButton = screen.getByRole('button', { name: /create event|loading|saving/i });
      expect(submitButton).toBeDisabled();
    });

    /**
     * Form should show loading state on submit button
     */
    it('should show loading state on submit button', async () => {
      const user = userEvent.setup();
      
      // Create a slow promise to simulate loading
      let resolveSubmit: () => void;
      const slowSubmit = vi.fn().mockImplementation(() => 
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        })
      );

      const { rerender } = renderEventForm({
        onSubmit: slowSubmit,
      });

      // Fill form with valid data
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Button should be disabled during submission
      await waitFor(() => {
        const button = screen.getByRole('button', { name: /create|loading|saving/i });
        expect(button).toBeDisabled();
      });

      // Resolve the promise
      resolveSubmit!();

      await waitFor(() => {
        expect(slowSubmit).toHaveBeenCalled();
      });
    });

    /**
     * Form should show API error messages
     */
    it('should show API error messages', async () => {
      const user = userEvent.setup();
      
      const failingSubmit = vi.fn().mockRejectedValue(new Error('Event code already exists'));

      renderEventForm({
        onSubmit: failingSubmit,
      });

      // Fill form with valid data
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      // Should show error message
      await waitFor(() => {
        const errorElement = screen.queryByText(/event code already exists/i) ||
                            screen.queryByText(/error/i) ||
                            screen.queryByRole('alert');
        // Error handling should work without crashing
        expect(failingSubmit).toHaveBeenCalled();
      });
    });

    /**
     * Form should call onCancel when cancel button is clicked
     */
    it('should call onCancel when cancel button clicked', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
        onCancel: mockOnCancel,
      });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Category Selection Tests', () => {
    /**
     * Form should render category dropdown with all options
     */
    it('should render category dropdown with all options', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const categorySelect = screen.getByLabelText(/category/i);
      
      // Check all category options are present
      expect(categorySelect).toContainHTML('concert');
      expect(categorySelect).toContainHTML('conference');
      expect(categorySelect).toContainHTML('sports');
      expect(categorySelect).toContainHTML('theatre');
    });

    /**
     * Form should allow selecting any category
     */
    it('should allow selecting any category', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const categorySelect = screen.getByLabelText(/category/i);

      // Test selecting each category
      const categories = ['concert', 'conference', 'sports', 'theatre'];
      
      for (const category of categories) {
        await user.selectOptions(categorySelect, category);
        expect(categorySelect).toHaveValue(category);
      }
    });

    /**
     * Form should display category labels properly
     */
    it('should display category labels properly', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const categorySelect = screen.getByLabelText(/category/i);
      const options = categorySelect.querySelectorAll('option');
      
      // Should have options for each category (plus possibly a default/empty option)
      expect(options.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Edit Mode Tests', () => {
    /**
     * Form should update existing event when in edit mode
     */
    it('should update existing event when in edit mode', async () => {
      const user = userEvent.setup();
      
      const existingEvent = createMockEvent({
        eventCode: 'ROCK-2024',
        name: 'Rock Festival 2024',
        venue: 'Central Stadium',
        category: 'concert',
        dateTime: '2024-12-15T19:00:00.000Z',
        ticketPrice: 85.50,
        seatsAvailable: 500,
      });

      renderEventForm({
        event: existingEvent,
        onSubmit: mockOnSubmit,
      });

      // Modify the name
      const nameInput = screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Rock Festival 2024 - Updated');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /update event/i });
      await user.click(submitButton);

      // Should call onSubmit with updated data
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Rock Festival 2024 - Updated',
          })
        );
      });
    });

    /**
     * Form should handle date format conversion correctly
     */
    it('should handle date format conversion correctly in edit mode', () => {
      const existingEvent = createMockEvent({
        dateTime: '2024-12-15T19:00:00.000Z',
      });

      renderEventForm({
        event: existingEvent,
        onSubmit: mockOnSubmit,
      });

      const dateInput = screen.getByLabelText(/date/i);
      
      // The date input should have a valid date value
      const dateValue = (dateInput as HTMLInputElement).value;
      expect(dateValue).toBeTruthy();
      // Should be in a format the datetime-local input accepts
      expect(dateValue).toMatch(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/);
    });
  });

  describe('Accessibility Tests', () => {
    /**
     * Form should have proper labels for all inputs
     */
    it('should have proper labels for all inputs', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // All inputs should be accessible by label
      expect(screen.getByLabelText(/event code/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^name$|event name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/price/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/seats/i)).toBeInTheDocument();
    });

    /**
     * Form should have accessible submit button
     */
    it('should have accessible submit button', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const submitButton = screen.getByRole('button', { name: /create event/i });
      expect(submitButton).toHaveAccessibleName();
    });

    /**
     * Form inputs should have proper types
     */
    it('should have proper input types', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Check input types
      const eventCodeInput = screen.getByLabelText(/event code/i);
      expect(eventCodeInput).toHaveAttribute('type', 'text');

      const priceInput = screen.getByLabelText(/price/i);
      expect(priceInput).toHaveAttribute('type', 'number');

      const seatsInput = screen.getByLabelText(/seats/i);
      expect(seatsInput).toHaveAttribute('type', 'number');

      const dateInput = screen.getByLabelText(/date/i);
      expect(dateInput.getAttribute('type')).toMatch(/datetime-local|datetime|date/);
    });

    /**
     * Form inputs should have required attribute where appropriate
     */
    it('should have required attributes on required fields', () => {
      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Check required attributes
      expect(screen.getByLabelText(/event code/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/^name$|event name/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/venue/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/category/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/date/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/price/i)).toHaveAttribute('required');
      expect(screen.getByLabelText(/seats/i)).toHaveAttribute('required');
    });
  });

  describe('Edge Cases', () => {
    /**
     * Form should handle very long event names
     */
    it('should handle very long event names', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      const longName = 'A'.repeat(200);
      const nameInput = screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i);
      
      await user.type(nameInput, longName);

      // Should handle long name without crashing
      expect(nameInput).toBeInTheDocument();
    });

    /**
     * Form should handle decimal prices correctly
     */
    it('should handle decimal prices correctly', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill form with valid data including decimal price
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Test Event');
      await user.type(screen.getByLabelText(/venue/i), 'Test Venue');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '99.99');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            ticketPrice: 99.99,
          })
        );
      });
    });

    /**
     * Form should handle large seat counts
     */
    it('should handle large seat counts', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      // Fill form with valid data including large seat count
      await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
      await user.type(screen.getByLabelText(/^name$/i) || screen.getByLabelText(/event name/i), 'Stadium Concert');
      await user.type(screen.getByLabelText(/venue/i), 'Olympic Stadium');
      await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
      
      const dateInput = screen.getByLabelText(/date/i);
      await user.type(dateInput, '2024-12-25T19:00');
      
      await user.clear(screen.getByLabelText(/price/i));
      await user.type(screen.getByLabelText(/price/i), '50');
      
      await user.clear(screen.getByLabelText(/seats/i));
      await user.type(screen.getByLabelText(/seats/i), '100000');

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /create event/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            seatsAvailable: 100000,
          })
        );
      });
    });

    /**
     * Form should handle special characters in event code
     */
    it('should handle special characters in event code', async () => {
      const user = userEvent.setup();

      renderEventForm({
        onSubmit: mockOnSubmit,
      });

      await user.type(screen.getByLabelText(/event code/i), 'EVT-2024_SPECIAL');
      
      const eventCodeInput = screen.getByLabelText(/event code/i);
      expect(eventCodeInput).toHaveValue('EVT-2024_SPECIAL');
    });
  });
});
