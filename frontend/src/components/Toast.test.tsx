import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toast, ToastProps } from './Toast';

describe('Toast', () => {
  const defaultProps: ToastProps = {
    message: 'Test message',
    type: 'success',
    onClose: vi.fn(),
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  /**
   * **Validates: Requirement 16.5**
   * Show success message when booking succeeds
   */
  describe('Success toast', () => {
    it('should render success toast with message', () => {
      render(<Toast {...defaultProps} type="success" message="Booking confirmed!" />);
      
      expect(screen.getByText('Booking confirmed!')).toBeInTheDocument();
      expect(screen.getByTestId('toast')).toHaveClass('bg-green-500');
    });

    it('should have success icon', () => {
      render(<Toast {...defaultProps} type="success" />);
      
      const toast = screen.getByTestId('toast');
      expect(toast.querySelector('svg')).toBeInTheDocument();
    });
  });

  /**
   * **Validates: Requirement 16.6**
   * Display error message when booking fails
   */
  describe('Error toast', () => {
    it('should render error toast with message', () => {
      render(<Toast {...defaultProps} type="error" message="Booking failed" />);
      
      expect(screen.getByText('Booking failed')).toBeInTheDocument();
      expect(screen.getByTestId('toast')).toHaveClass('bg-red-500');
    });

    it('should have error icon', () => {
      render(<Toast {...defaultProps} type="error" />);
      
      const toast = screen.getByTestId('toast');
      expect(toast.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('Auto-dismiss', () => {
    it('should auto-dismiss after default duration (5000ms)', () => {
      const onClose = vi.fn();
      render(<Toast {...defaultProps} onClose={onClose} />);
      
      expect(onClose).not.toHaveBeenCalled();
      
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should auto-dismiss after custom duration', () => {
      const onClose = vi.fn();
      render(<Toast {...defaultProps} onClose={onClose} duration={3000} />);
      
      act(() => {
        vi.advanceTimersByTime(2999);
      });
      expect(onClose).not.toHaveBeenCalled();
      
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Manual close', () => {
    it('should call onClose when close button is clicked', async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const onClose = vi.fn();
      
      render(<Toast {...defaultProps} onClose={onClose} />);
      
      const closeButton = screen.getByRole('button', { name: /close notification/i });
      await user.click(closeButton);
      
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('should have role="alert" for screen readers', () => {
      render(<Toast {...defaultProps} />);
      
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should have aria-live="polite"', () => {
      render(<Toast {...defaultProps} />);
      
      expect(screen.getByTestId('toast')).toHaveAttribute('aria-live', 'polite');
    });

    it('should have accessible close button', () => {
      render(<Toast {...defaultProps} />);
      
      expect(screen.getByRole('button', { name: /close notification/i })).toBeInTheDocument();
    });
  });
});
