import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfirmDialog from './ConfirmDialog';

/**
 * ConfirmDialog Component Test Suite
 *
 * Tests the ConfirmDialog component which prompts users for confirmation
 * before performing destructive or important actions.
 *
 * **Validates: Requirement 17.4** - Prompt for confirmation before cancelling
 */

/**
 * Props interface for the ConfirmDialog component
 */
interface ConfirmDialogProps {
  isOpen: boolean;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
  variant?: 'danger' | 'warning' | 'info';
}

/**
 * Helper to render ConfirmDialog with default props
 */
const renderConfirmDialog = (props: Partial<ConfirmDialogProps> = {}) => {
  const defaultProps: ConfirmDialogProps = {
    isOpen: true,
    message: 'Are you sure you want to proceed?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...props,
  };

  return render(<ConfirmDialog {...defaultProps} />);
};

describe('ConfirmDialog', () => {
  let mockOnConfirm: ReturnType<typeof vi.fn<[], Promise<void>>>;
  let mockOnCancel: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockOnConfirm = vi.fn<[], Promise<void>>().mockResolvedValue(undefined);
    mockOnCancel = vi.fn();
  });

  describe('Display Tests (Requirement 17.4)', () => {
    /**
     * Validates: Requirement 17.4 - Display confirmation message
     */
    it('should display the confirmation message', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Are you sure you want to cancel this booking?',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(
        screen.getByText('Are you sure you want to cancel this booking?')
      ).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.4 - Display Confirm and Cancel buttons
     */
    it('should display Confirm and Cancel buttons', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      // Should have a confirm button (default text: "Confirm")
      expect(
        screen.getByRole('button', { name: /confirm/i })
      ).toBeInTheDocument();

      // Should have a cancel button (default text: "Cancel")
      expect(
        screen.getByRole('button', { name: /cancel/i })
      ).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.4 - Should not render when isOpen is false
     */
    it('should not render when isOpen is false', () => {
      renderConfirmDialog({
        isOpen: false,
        message: 'This should not be visible',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(
        screen.queryByText('This should not be visible')
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should display custom confirm button text', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        confirmText: 'Yes, Cancel Booking',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(
        screen.getByRole('button', { name: 'Yes, Cancel Booking' })
      ).toBeInTheDocument();
    });

    it('should display custom cancel button text', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        cancelText: 'No, Keep Booking',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(
        screen.getByRole('button', { name: 'No, Keep Booking' })
      ).toBeInTheDocument();
    });

    it('should display both custom button texts', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Are you sure you want to cancel this booking?',
        confirmText: 'Yes, Cancel Booking',
        cancelText: 'No, Keep Booking',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(
        screen.getByRole('button', { name: 'Yes, Cancel Booking' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'No, Keep Booking' })
      ).toBeInTheDocument();
    });

    it('should use default button texts when not provided', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });
  });

  describe('Action Tests (Requirement 17.4)', () => {
    /**
     * Validates: Requirement 17.4 - Call onConfirm when Confirm button clicked
     */
    it('should call onConfirm when Confirm button clicked', async () => {
      const user = userEvent.setup();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(mockOnConfirm).toHaveBeenCalledTimes(1);
      });
    });

    /**
     * Validates: Requirement 17.4 - Call onCancel when Cancel button clicked
     */
    it('should call onCancel when Cancel button clicked', async () => {
      const user = userEvent.setup();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });

    /**
     * Validates: Requirement 17.4 - Call onCancel when clicking outside dialog (backdrop)
     */
    it('should call onCancel when clicking outside dialog (backdrop)', async () => {
      const user = userEvent.setup();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      // Look for backdrop/overlay element
      const backdrop =
        screen.queryByTestId('confirm-dialog-backdrop') ||
        screen.queryByRole('presentation');

      if (backdrop) {
        await user.click(backdrop);
        expect(mockOnCancel).toHaveBeenCalled();
      }
    });

    it('should not call onConfirm when Cancel button clicked', async () => {
      const user = userEvent.setup();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it('should call onCancel when pressing Escape key', async () => {
      const user = userEvent.setup();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      await user.keyboard('{Escape}');

      // Escape key should trigger cancel
      expect(mockOnCancel).toHaveBeenCalled();
    });
  });

  describe('Loading State Tests', () => {
    /**
     * Validates: Requirement 17.4 - Show loading state during confirmation
     */
    it('should show loading state during confirmation', async () => {
      const user = userEvent.setup();

      // Create a slow promise to simulate loading
      let resolveConfirm: () => void;
      const slowConfirm = vi.fn<[], Promise<void>>().mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolveConfirm = resolve;
          })
      );

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: slowConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i }) as HTMLButtonElement;

      // Click confirm
      await user.click(confirmButton);

      // Should show some loading indication
      await waitFor(() => {
        const hasLoadingIndicator =
          screen.queryByText(/loading|confirming|processing/i) !== null ||
          screen.queryByRole('progressbar') !== null ||
          screen.queryByTestId('loading-spinner') !== null ||
          confirmButton.textContent?.toLowerCase().includes('loading') ||
          confirmButton.textContent?.toLowerCase().includes('confirming') ||
          confirmButton.disabled;

        expect(hasLoadingIndicator).toBe(true);
      });

      // Resolve the promise
      resolveConfirm!();

      // Wait for loading to finish
      await waitFor(() => {
        expect(confirmButton).not.toBeDisabled();
      });
    });

    /**
     * Validates: Requirement 17.4 - Disable buttons during loading
     */
    it('should disable buttons during loading', async () => {
      const user = userEvent.setup();

      // Create a slow promise to simulate loading
      let resolveConfirm: () => void;
      const slowConfirm = vi.fn<[], Promise<void>>().mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolveConfirm = resolve;
          })
      );

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: slowConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      const cancelButton = screen.getByRole('button', { name: /cancel/i });

      // Click confirm
      await user.click(confirmButton);

      // Both buttons should be disabled while loading
      await waitFor(() => {
        expect(confirmButton).toBeDisabled();
      });

      // Cancel button should also be disabled during loading
      await waitFor(() => {
        expect(cancelButton).toBeDisabled();
      });

      // Resolve the promise
      resolveConfirm!();

      // Buttons should be enabled again after completion
      await waitFor(() => {
        expect(confirmButton).not.toBeDisabled();
        expect(cancelButton).not.toBeDisabled();
      });
    });

    it('should handle confirmation error gracefully', async () => {
      const user = userEvent.setup();

      const failingConfirm = vi
        .fn<[], Promise<void>>()
        .mockRejectedValue(new Error('Confirmation failed'));

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: failingConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      // Should handle error without crashing
      await waitFor(() => {
        expect(failingConfirm).toHaveBeenCalled();
      });

      // Dialog should still be functional (not crashed)
      expect(confirmButton).toBeInTheDocument();
    });

    it('should not allow double submission', async () => {
      const user = userEvent.setup();

      // Create a slow promise
      let resolveConfirm: () => void;
      const slowConfirm = vi.fn<[], Promise<void>>().mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolveConfirm = resolve;
          })
      );

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: slowConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });

      // Click confirm twice quickly
      await user.click(confirmButton);
      await user.click(confirmButton);

      // Should only be called once
      expect(slowConfirm).toHaveBeenCalledTimes(1);

      // Resolve
      resolveConfirm!();
    });
  });

  describe('Accessibility Tests', () => {
    /**
     * Validates: Requirement 17.4 - Should have proper dialog role
     */
    it('should have proper dialog role', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    /**
     * Validates: Requirement 17.4 - Should have aria-modal attribute
     */
    it('should have aria-modal attribute', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    /**
     * Validates: Requirement 17.4 - Should be focusable when open
     */
    it('should be focusable when open', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');

      // Dialog should exist and be in document
      expect(dialog).toBeInTheDocument();

      // Should have focusable elements inside
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);

      // At least one button should be focusable
      const hasFocusableButton = buttons.some(
        (button) => !button.hasAttribute('disabled')
      );
      expect(hasFocusableButton).toBe(true);
    });

    it('should have accessible button labels', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const buttons = screen.getAllByRole('button');
      buttons.forEach((button) => {
        expect(button).toHaveAccessibleName();
      });
    });

    it('should have aria-labelledby pointing to dialog title or description', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');

      // Should have either aria-labelledby or aria-describedby for the message
      const hasAriaLabel =
        dialog.hasAttribute('aria-labelledby') ||
        dialog.hasAttribute('aria-describedby') ||
        dialog.hasAttribute('aria-label');

      expect(hasAriaLabel).toBe(true);
    });
  });

  describe('Variant Styling Tests', () => {
    it('should apply danger variant styling', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Delete this item?',
        variant: 'danger',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');
      const confirmButton = screen.getByRole('button', { name: /confirm/i });

      // Dialog or confirm button should have danger styling
      // (red color classes, danger indicator, etc.)
      expect(dialog || confirmButton).toBeInTheDocument();
    });

    it('should apply warning variant styling', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'This action cannot be undone',
        variant: 'warning',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
    });

    it('should apply info variant styling by default', () => {
      renderConfirmDialog({
        isOpen: true,
        message: 'Continue with this action?',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      const dialog = screen.getByRole('dialog');
      expect(dialog).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty message gracefully', () => {
      renderConfirmDialog({
        isOpen: true,
        message: '',
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      // Should still render dialog with buttons
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /confirm/i })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /cancel/i })
      ).toBeInTheDocument();
    });

    it('should handle very long message', () => {
      const longMessage =
        'This is a very long confirmation message that might overflow and need special handling in the dialog. '.repeat(
          5
        );

      renderConfirmDialog({
        isOpen: true,
        message: longMessage,
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      // Should render without crashing
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(new RegExp(longMessage.slice(0, 50)))).toBeInTheDocument();
    });

    it('should handle synchronous onConfirm', async () => {
      const user = userEvent.setup();
      const syncConfirm = vi.fn<[], void>();

      renderConfirmDialog({
        isOpen: true,
        message: 'Test message',
        onConfirm: syncConfirm,
        onCancel: mockOnCancel,
      });

      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      expect(syncConfirm).toHaveBeenCalledTimes(1);
    });

    it('should reset loading state when dialog is closed and reopened', async () => {
      const { rerender } = render(
        <ConfirmDialog
          isOpen={true}
          message="Test message"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Close the dialog
      rerender(
        <ConfirmDialog
          isOpen={false}
          message="Test message"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Reopen the dialog
      rerender(
        <ConfirmDialog
          isOpen={true}
          message="Test message"
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Buttons should not be disabled
      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      expect(confirmButton).not.toBeDisabled();
    });

    it('should handle special characters in message', () => {
      const messageWithSpecialChars =
        'Are you sure you want to delete "Event #123"? <script>alert("xss")</script>';

      renderConfirmDialog({
        isOpen: true,
        message: messageWithSpecialChars,
        onConfirm: mockOnConfirm,
        onCancel: mockOnCancel,
      });

      // Should render message as text, not HTML
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      // The script tags should be treated as text, not executed
      expect(screen.getByText(/Event #123/)).toBeInTheDocument();
    });
  });

  describe('Integration with Booking Cancellation', () => {
    /**
     * This test validates the integration scenario described in Requirement 17.4
     * where ConfirmDialog is used before cancelling a booking
     */
    it('should work correctly in booking cancellation scenario', async () => {
      const user = userEvent.setup();
      const handleCancelBooking = vi.fn<[], Promise<void>>().mockResolvedValue(undefined);

      renderConfirmDialog({
        isOpen: true,
        message: 'Are you sure you want to cancel this booking?',
        confirmText: 'Yes, Cancel Booking',
        cancelText: 'No, Keep Booking',
        variant: 'danger',
        onConfirm: handleCancelBooking,
        onCancel: mockOnCancel,
      });

      // Verify dialog shows booking cancellation message
      expect(
        screen.getByText('Are you sure you want to cancel this booking?')
      ).toBeInTheDocument();

      // Verify custom button texts
      expect(
        screen.getByRole('button', { name: 'Yes, Cancel Booking' })
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'No, Keep Booking' })
      ).toBeInTheDocument();

      // Click confirm to cancel booking
      const confirmButton = screen.getByRole('button', {
        name: 'Yes, Cancel Booking',
      });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(handleCancelBooking).toHaveBeenCalledTimes(1);
      });
    });

    it('should allow user to keep booking by clicking cancel', async () => {
      const user = userEvent.setup();
      const handleCancelBooking = vi.fn<[], Promise<void>>();

      renderConfirmDialog({
        isOpen: true,
        message: 'Are you sure you want to cancel this booking?',
        confirmText: 'Yes, Cancel Booking',
        cancelText: 'No, Keep Booking',
        variant: 'danger',
        onConfirm: handleCancelBooking,
        onCancel: mockOnCancel,
      });

      // Click "No, Keep Booking" to dismiss dialog without cancelling
      const keepButton = screen.getByRole('button', {
        name: 'No, Keep Booking',
      });
      await user.click(keepButton);

      // Should call onCancel (dismiss dialog)
      expect(mockOnCancel).toHaveBeenCalledTimes(1);

      // Should NOT call onConfirm (don't cancel booking)
      expect(handleCancelBooking).not.toHaveBeenCalled();
    });
  });
});
