import React, { useState, useEffect, useCallback, useId } from 'react';

/**
 * Props for the ConfirmDialog component
 */
export interface ConfirmDialogProps {
  /** Whether the dialog is open */
  isOpen: boolean;
  /** Message to display in the dialog */
  message: string;
  /** Text for the confirm button (default: "Confirm") */
  confirmText?: string;
  /** Text for the cancel button (default: "Cancel") */
  cancelText?: string;
  /** Callback when confirm button is clicked */
  onConfirm: () => Promise<void> | void;
  /** Callback when cancel button is clicked or dialog is dismissed */
  onCancel: () => void;
  /** Styling variant for the dialog */
  variant?: 'danger' | 'warning' | 'info';
}

/**
 * ConfirmDialog component
 * Displays a modal dialog prompting the user for confirmation before an action.
 *
 * **Validates: Requirement 17.4** - Prompt for confirmation before cancelling
 */
export function ConfirmDialog({
  isOpen,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'info',
}: ConfirmDialogProps): React.ReactElement | null {
  const [loading, setLoading] = useState(false);
  const titleId = useId();

  // Reset loading state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setLoading(false);
    }
  }, [isOpen]);

  // Handle Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onCancel]);

  const handleConfirm = useCallback(async () => {
    // Prevent double submission
    if (loading) {
      return;
    }

    setLoading(true);
    try {
      await onConfirm();
    } catch (error) {
      // Handle error gracefully - keep dialog functional
      console.error('Confirmation error:', error);
    } finally {
      setLoading(false);
    }
  }, [loading, onConfirm]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Only close if clicking directly on backdrop and not loading
      if (e.target === e.currentTarget && !loading) {
        onCancel();
      }
    },
    [loading, onCancel]
  );

  // Don't render if not open
  if (!isOpen) {
    return null;
  }

  // Variant-based styling for the confirm button
  const getConfirmButtonClasses = (): string => {
    const baseClasses =
      'px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

    if (loading) {
      switch (variant) {
        case 'danger':
          return `${baseClasses} bg-red-400 text-white cursor-wait`;
        case 'warning':
          return `${baseClasses} bg-yellow-400 text-gray-900 cursor-wait`;
        default:
          return `${baseClasses} bg-blue-400 text-white cursor-wait`;
      }
    }

    switch (variant) {
      case 'danger':
        return `${baseClasses} bg-red-600 text-white hover:bg-red-700`;
      case 'warning':
        return `${baseClasses} bg-yellow-500 text-gray-900 hover:bg-yellow-600`;
      default:
        return `${baseClasses} bg-blue-600 text-white hover:bg-blue-700`;
    }
  };

  // Variant-based styling for the dialog header/icon area
  const getVariantIconColor = (): string => {
    switch (variant) {
      case 'danger':
        return 'text-red-600';
      case 'warning':
        return 'text-yellow-500';
      default:
        return 'text-blue-600';
    }
  };

  const getVariantIcon = (): React.ReactElement => {
    switch (variant) {
      case 'danger':
        return (
          <svg
            className="w-6 h-6"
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
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        );
      case 'warning':
        return (
          <svg
            className="w-6 h-6"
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
      default:
        return (
          <svg
            className="w-6 h-6"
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
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4"
      onClick={handleBackdropClick}
      data-testid="confirm-dialog-backdrop"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white sm:rounded-lg shadow-xl max-w-md w-full sm:mx-4 overflow-hidden rounded-t-2xl sm:rounded-t-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Body */}
        <div className="px-4 sm:px-6 py-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left">
            {/* Icon */}
            <div
              className={`flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-opacity-10 mb-4 sm:mb-0 ${
                variant === 'danger'
                  ? 'bg-red-100'
                  : variant === 'warning'
                    ? 'bg-yellow-100'
                    : 'bg-blue-100'
              } ${getVariantIconColor()}`}
            >
              {getVariantIcon()}
            </div>

            {/* Message */}
            <div className="sm:ml-4 flex-1">
              <h3
                id={titleId}
                className="text-lg font-medium text-gray-900 mb-2"
              >
                {variant === 'danger'
                  ? 'Confirm Action'
                  : variant === 'warning'
                    ? 'Warning'
                    : 'Confirmation'}
              </h3>
              <p className="text-gray-600 text-sm sm:text-base">{message}</p>
            </div>
          </div>
        </div>

        {/* Footer with buttons */}
        <div className="bg-gray-50 px-4 sm:px-6 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="w-full sm:w-auto px-4 py-3 sm:py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 active:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] sm:min-h-[44px]"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className={`w-full sm:w-auto min-h-[48px] sm:min-h-[44px] ${getConfirmButtonClasses()}`}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4"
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
                Loading...
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
