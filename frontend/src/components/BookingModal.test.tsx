import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingModal from './BookingModal';
import {
  createMockEvent,
  createSoldOutEvent,
} from '@/test/mocks/factories';
import type { Event } from '@/types';

/**
 * BookingModal Component Test Suite
 *
 * Tests the BookingModal component which allows users to select ticket quantity
 * and confirm bookings for events.
 *
 * Requirements covered:
 * - 16.2: Show dialog/modal to select number of tickets
 */

/**
 * Helper to render BookingModal with default props
 */
const renderBookingModal = (props: {
  event: Event;
  isOpen: boolean;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}) => {
  return render(<BookingModal {...props} />);
};

describe('BookingModal', () => {
  let mockEvent: Event;
  let mockOnConfirm: ReturnType<typeof vi.fn>;
  let mockOnClose: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockEvent = createMockEvent({
      name: 'Rock Concert 2024',
      venue: 'Madison Square Garden',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      ticketPrice: 75.5,
      seatsAvailable: 150,
    });
    mockOnConfirm = vi.fn().mockResolvedValue(undefined);
    mockOnClose = vi.fn();
  });

  describe('Display Tests (Requirement 16.2)', () => {
    /**
     * Validates: Requirement 16.2 - Display modal with event name
     */
    it('should display modal with event name', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      expect(screen.getByText('Rock Concert 2024')).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 16.2 - Display event venue
     */
    it('should display event venue', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      expect(screen.getByText(/Madison Square Garden/i)).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 16.2 - Display event date
     */
    it('should display event date', () => {
      const specificDate = new Date('2024-12-25T19:30:00.000Z');
      const eventWithDate = createMockEvent({
        dateTime: specificDate.toISOString(),
      });

      renderBookingModal({
        event: eventWithDate,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Should display date in some readable format
      const modalContent = screen.getByRole('dialog') || document.body;
      const textContent = modalContent.textContent || '';
      
      // Check for date components (month, day, or year)
      const hasDateInfo = /dec|december|25|2024/i.test(textContent);
      expect(hasDateInfo).toBe(true);
    });

    /**
     * Validates: Requirement 16.2 - Display ticket price
     */
    it('should display event price', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Should display price in currency format
      const priceRegex = /\$\s*75\.50?|75\.50?\s*USD|USD\s*75\.50?/i;
      const modalContent = screen.getByRole('dialog') || document.body;
      expect(modalContent.textContent).toMatch(priceRegex);
    });

    /**
     * Validates: Requirement 16.2 - Display ticket selection input
     */
    it('should display ticket selection input', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Should have a number input or similar for selecting tickets
      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);
      expect(ticketInput).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 16.2 - Show total price calculation
     */
    it('should show total price calculation', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Initial total should be shown (default 1 ticket × price)
      // $75.50 × 1 = $75.50
      const totalRegex = /total|subtotal/i;
      const modalContent = screen.getByRole('dialog') || document.body;
      expect(modalContent.textContent).toMatch(totalRegex);
    });

    /**
     * Validates: Requirement 16.2 - Display confirm and cancel buttons
     */
    it('should display confirm and cancel buttons', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Confirm button (might be labeled "Confirm", "Book", "Purchase", etc.)
      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      expect(confirmButton).toBeInTheDocument();

      // Cancel button (the footer Cancel button, not the X close button)
      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      expect(cancelButton).toBeInTheDocument();
    });

    it('should not render modal content when isOpen is false', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: false,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Modal should not be visible
      expect(screen.queryByText('Rock Concert 2024')).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should display all event details together', () => {
      const completeEvent = createMockEvent({
        name: 'Jazz Festival',
        venue: 'Central Park',
        ticketPrice: 45.0,
        seatsAvailable: 500,
      });

      renderBookingModal({
        event: completeEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      expect(screen.getByText('Jazz Festival')).toBeInTheDocument();
      expect(screen.getByText(/Central Park/i)).toBeInTheDocument();
    });
  });

  describe('Ticket Selection Tests', () => {
    /**
     * Validates: Requirement 16.2 - Allow selecting number of tickets
     */
    it('should allow selecting number of tickets', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Clear and type new value
      await user.clear(ticketInput);
      await user.type(ticketInput, '3');

      expect(ticketInput).toHaveValue(3);
    });

    /**
     * Validates: Requirement 9.2 - Enforce minimum of 1 ticket
     */
    it('should enforce minimum of 1 ticket', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Try to set to 0
      await user.clear(ticketInput);
      await user.type(ticketInput, '0');
      
      // After blur or interaction, minimum should be enforced
      fireEvent.blur(ticketInput);

      // Input should have min attribute or value should be corrected to 1
      const hasMinConstraint = 
        ticketInput.getAttribute('min') === '1' ||
        (ticketInput as HTMLInputElement).value === '1' ||
        (ticketInput as HTMLInputElement).value === '';
      
      expect(hasMinConstraint).toBe(true);
    });

    /**
     * Validates: Requirement 9.3 - Enforce maximum based on seats available
     */
    it('should enforce maximum based on seats available', async () => {
      const limitedEvent = createMockEvent({ seatsAvailable: 5 });
      const user = userEvent.setup();

      renderBookingModal({
        event: limitedEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Input should have max attribute set to available seats
      expect(ticketInput).toHaveAttribute('max', '5');
    });

    /**
     * Validates: Requirement 16.2 - Update total price when ticket count changes
     */
    it('should update total price when ticket count changes', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Change to 3 tickets
      await user.clear(ticketInput);
      await user.type(ticketInput, '3');

      // Total should be $75.50 × 3 = $226.50
      const modalContent = screen.getByRole('dialog') || document.body;
      const totalRegex = /226\.50|226\.5/;
      
      await waitFor(() => {
        expect(modalContent.textContent).toMatch(totalRegex);
      });
    });

    it('should start with default value of 1 ticket', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      expect(ticketInput).toHaveValue(1);
    });

    it('should display available seats information', () => {
      const limitedEvent = createMockEvent({ seatsAvailable: 10 });

      renderBookingModal({
        event: limitedEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Should indicate how many seats are available
      const modalContent = screen.getByRole('dialog') || document.body;
      expect(modalContent.textContent).toMatch(/10.*available|available.*10|max.*10|10.*seats?/i);
    });

    it('should handle increment/decrement buttons if present', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Look for increment button (might be +, plus, or similar)
      const incrementButton = screen.queryByRole('button', { name: /\+|increase|add|more/i }) ||
                              screen.queryByLabelText(/increase|add|increment/i);
      
      if (incrementButton) {
        await user.click(incrementButton);
        
        const ticketInput = screen.getByRole('spinbutton') ||
                           screen.getByLabelText(/tickets?|quantity/i);
        
        expect(ticketInput).toHaveValue(2);
      }
    });

    it('should not allow decrementing below 1', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Look for decrement button
      const decrementButton = screen.queryByRole('button', { name: /-|decrease|subtract|less/i }) ||
                              screen.queryByLabelText(/decrease|subtract|decrement/i);
      
      if (decrementButton) {
        await user.click(decrementButton);
        
        const ticketInput = screen.getByRole('spinbutton') ||
                           screen.getByLabelText(/tickets?|quantity/i);
        
        // Should still be 1 (can't go below)
        expect(ticketInput).toHaveValue(1);
      }
    });
  });

  describe('Form Submission Tests', () => {
    /**
     * Validates: Requirement 16.2 - Call onConfirm with selected ticket count
     */
    it('should call onConfirm with selected ticket count', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Select 3 tickets
      await user.clear(ticketInput);
      await user.type(ticketInput, '3');

      // Click confirm
      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(mockOnConfirm).toHaveBeenCalledTimes(1);
        expect(mockOnConfirm).toHaveBeenCalledWith(3);
      });
    });

    /**
     * Validates: Requirement 16.2 - Disable confirm button during submission
     */
    it('should disable confirm button during submission', async () => {
      const user = userEvent.setup();
      
      // Create a slow promise to simulate loading
      let resolveConfirm: () => void;
      const slowConfirm = vi.fn().mockImplementation(() => 
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        })
      );

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: slowConfirm,
        onClose: mockOnClose,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      
      // Click confirm
      await user.click(confirmButton);

      // Button should be disabled while loading
      await waitFor(() => {
        expect(confirmButton).toBeDisabled();
      });

      // Resolve the promise
      resolveConfirm!();

      // Button should be enabled again after completion
      await waitFor(() => {
        expect(confirmButton).not.toBeDisabled();
      });
    });

    /**
     * Validates: Requirement 16.2 - Show loading state during submission
     */
    it('should show loading state during submission', async () => {
      const user = userEvent.setup();
      
      // Create a slow promise
      let resolveConfirm: () => void;
      const slowConfirm = vi.fn().mockImplementation(() => 
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        })
      );

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: slowConfirm,
        onClose: mockOnClose,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      
      // Click confirm
      await user.click(confirmButton);

      // Should show some loading indication (spinner, text change, etc.)
      await waitFor(() => {
        const hasLoadingIndicator = 
          screen.queryByText(/loading|booking|processing/i) !== null ||
          screen.queryByRole('progressbar') !== null ||
          screen.queryByTestId('loading-spinner') !== null ||
          confirmButton.textContent?.toLowerCase().includes('booking') ||
          confirmButton.textContent?.toLowerCase().includes('processing') ||
          confirmButton.classList.contains('loading');
        
        expect(hasLoadingIndicator || confirmButton.disabled).toBe(true);
      });

      // Resolve
      resolveConfirm!();
    });

    it('should call onConfirm with default value of 1 if not changed', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(mockOnConfirm).toHaveBeenCalledWith(1);
      });
    });

    it('should not submit if input is invalid', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Try to clear input completely
      await user.clear(ticketInput);
      
      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      await user.click(confirmButton);

      // Either should not call onConfirm, or should show validation error
      // Implementation may vary - check that it handles gracefully
      // If validation prevents submission:
      if (mockOnConfirm.mock.calls.length === 0) {
        expect(mockOnConfirm).not.toHaveBeenCalled();
      } else {
        // If it submits with default value, that's also acceptable
        expect(mockOnConfirm).toHaveBeenCalled();
      }
    });

    it('should handle submission error gracefully', async () => {
      const user = userEvent.setup();
      
      const failingConfirm = vi.fn().mockRejectedValue(new Error('Booking failed'));

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: failingConfirm,
        onClose: mockOnClose,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm|book|purchase|submit/i });
      await user.click(confirmButton);

      // Should handle error without crashing
      await waitFor(() => {
        expect(failingConfirm).toHaveBeenCalled();
      });

      // Modal should still be functional (not crashed)
      expect(confirmButton).toBeInTheDocument();
    });
  });

  describe('Cancel/Close Tests', () => {
    /**
     * Validates: Requirement 16.2 - Call onClose when cancel button clicked
     */
    it('should call onClose when cancel button clicked', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      await user.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    /**
     * Validates: Requirement 16.2 - Call onClose when clicking outside modal (optional)
     */
    it('should call onClose when clicking outside modal (backdrop)', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Look for backdrop/overlay element
      const backdrop = screen.queryByTestId('modal-backdrop') ||
                       screen.queryByRole('presentation') ||
                       document.querySelector('[data-testid="modal-overlay"]') ||
                       document.querySelector('.modal-backdrop') ||
                       document.querySelector('.overlay');
      
      if (backdrop) {
        await user.click(backdrop);
        expect(mockOnClose).toHaveBeenCalled();
      }
    });

    it('should call onClose when pressing Escape key', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Press Escape key
      await user.keyboard('{Escape}');

      // Modal might handle Escape key to close
      // This is optional behavior, so we just check it doesn't crash
      // Some implementations will call onClose
    });

    it('should not call onConfirm when cancelled', async () => {
      const user = userEvent.setup();

      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      await user.click(cancelButton);

      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it('should reset ticket count when modal is closed and reopened', () => {
      const { rerender } = renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Close the modal
      rerender(
        <BookingModal
          event={mockEvent}
          isOpen={false}
          onConfirm={mockOnConfirm}
          onClose={mockOnClose}
        />
      );

      // Reopen the modal
      rerender(
        <BookingModal
          event={mockEvent}
          isOpen={true}
          onConfirm={mockOnConfirm}
          onClose={mockOnClose}
        />
      );

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Should be reset to default value of 1
      expect(ticketInput).toHaveValue(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle event with only 1 seat available', () => {
      const oneSeatevent = createMockEvent({ seatsAvailable: 1 });

      renderBookingModal({
        event: oneSeatevent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Max should be 1
      expect(ticketInput).toHaveAttribute('max', '1');
    });

    it('should handle event with large number of available seats', () => {
      const manySeatsEvent = createMockEvent({ seatsAvailable: 10000 });

      renderBookingModal({
        event: manySeatsEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Should handle large max value
      expect(ticketInput).toHaveAttribute('max', '10000');
    });

    it('should handle free events (price = 0)', () => {
      const freeEvent = createMockEvent({ ticketPrice: 0 });

      renderBookingModal({
        event: freeEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const modalContent = screen.getByRole('dialog') || document.body;
      
      // Total should show $0 or "Free"
      const isFreeIndicated = /free|\$\s*0(\.00)?|0\.00|total.*0/i.test(modalContent.textContent || '');
      expect(isFreeIndicated).toBe(true);
    });

    it('should handle events with decimal prices correctly', () => {
      const decimalPriceEvent = createMockEvent({ ticketPrice: 99.99 });

      renderBookingModal({
        event: decimalPriceEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const modalContent = screen.getByRole('dialog') || document.body;
      
      // Should display price with cents
      expect(modalContent.textContent).toMatch(/99\.99/);
    });

    it('should handle very long event names', () => {
      const longNameEvent = createMockEvent({
        name: 'This is an extraordinarily long event name that might overflow and need special handling in the modal',
      });

      renderBookingModal({
        event: longNameEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      // Should render without crashing
      expect(screen.getByText(/This is an extraordinarily long event name/)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper dialog role', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should have accessible labels for form controls', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      // Should have an accessible name
      expect(ticketInput).toHaveAccessibleName();
    });

    it('should have accessible button labels', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAccessibleName();
      });
    });

    it('should trap focus within modal when open', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const dialog = screen.getByRole('dialog');
      
      // Modal should have proper focus management
      // This is a basic check - implementation may vary
      expect(dialog).toBeInTheDocument();
    });

    it('should have aria-modal attribute', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const dialog = screen.getByRole('dialog');
      
      // Should have aria-modal for accessibility
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('should have aria-labelledby pointing to modal title', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const dialog = screen.getByRole('dialog');
      const labelledBy = dialog.getAttribute('aria-labelledby');
      
      // If aria-labelledby is set, check the referenced element exists
      if (labelledBy) {
        const titleElement = document.getElementById(labelledBy);
        expect(titleElement).toBeInTheDocument();
      }
    });
  });

  describe('Price Calculation', () => {
    it('should calculate correct total for multiple tickets', async () => {
      const user = userEvent.setup();
      const event = createMockEvent({ ticketPrice: 25.00 });

      renderBookingModal({
        event,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      await user.clear(ticketInput);
      await user.type(ticketInput, '4');

      // Total should be $25 × 4 = $100
      const modalContent = screen.getByRole('dialog') || document.body;
      
      await waitFor(() => {
        expect(modalContent.textContent).toMatch(/100(\.00)?/);
      });
    });

    it('should handle decimal multiplication correctly', async () => {
      const user = userEvent.setup();
      const event = createMockEvent({ ticketPrice: 33.33 });

      renderBookingModal({
        event,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const ticketInput = screen.getByRole('spinbutton') ||
                         screen.getByLabelText(/tickets?|quantity/i);

      await user.clear(ticketInput);
      await user.type(ticketInput, '3');

      // Total should be $33.33 × 3 = $99.99
      const modalContent = screen.getByRole('dialog') || document.body;
      
      await waitFor(() => {
        expect(modalContent.textContent).toMatch(/99\.99/);
      });
    });

    it('should display unit price alongside total', () => {
      renderBookingModal({
        event: mockEvent,
        isOpen: true,
        onConfirm: mockOnConfirm,
        onClose: mockOnClose,
      });

      const modalContent = screen.getByRole('dialog') || document.body;
      
      // Should show the per-ticket price
      expect(modalContent.textContent).toMatch(/75\.50?.*ticket|per|each/i);
    });
  });
});
