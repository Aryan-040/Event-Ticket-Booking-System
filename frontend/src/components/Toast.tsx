import React, { useEffect, useCallback } from 'react';

/**
 * Toast notification type variants
 */
export type ToastType = 'success' | 'error';

/**
 * Props for the Toast component
 */
export interface ToastProps {
  /** Message to display in the toast */
  message: string;
  /** Type of toast - determines styling */
  type: ToastType;
  /** Callback when toast is closed */
  onClose: () => void;
  /** Duration in ms before auto-close (default: 5000) */
  duration?: number;
}

/**
 * Get icon SVG based on toast type
 */
const ToastIcon: React.FC<{ type: ToastType }> = ({ type }) => {
  if (type === 'success') {
    return (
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
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    );
  }
  
  return (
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
        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
};

/**
 * Toast component for displaying notification messages
 * 
 * Displays a toast notification that auto-dismisses after a duration.
 * Supports success and error variants with appropriate styling.
 * 
 * **Validates: Requirements 16.5, 16.6**
 * - 16.5: Show success message when booking succeeds
 * - 16.6: Display error message when booking fails
 */
export function Toast({
  message,
  type,
  onClose,
  duration = 5000,
}: ToastProps): React.ReactElement {
  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Auto-dismiss after duration
  useEffect(() => {
    const timer = setTimeout(handleClose, duration);
    return () => clearTimeout(timer);
  }, [duration, handleClose]);

  // Determine styling based on type
  const baseClasses = 'fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg max-w-md animate-slide-in';
  const typeClasses = type === 'success'
    ? 'bg-green-500 text-white'
    : 'bg-red-500 text-white';

  return (
    <div
      className={`${baseClasses} ${typeClasses}`}
      role="alert"
      aria-live="polite"
      data-testid="toast"
    >
      <ToastIcon type={type} />
      <span className="flex-1 text-sm font-medium">{message}</span>
      <button
        onClick={handleClose}
        className="p-1 rounded hover:bg-white/20 transition-colors"
        aria-label="Close notification"
      >
        <svg
          className="w-4 h-4"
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
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}

export default Toast;
