import React, { useState, useEffect, useCallback } from 'react';
import type { Event, CreateEventDTO, UpdateEventDTO } from '@/types';
import { eventApi } from '@/services/eventApi';
import { EventCard } from '@/components/EventCard';
import { EventForm } from '@/components/EventForm';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Toast, type ToastProps } from '@/components/Toast';

/**
 * Props for the Modal component (internal)
 */
interface ModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Simple Modal component for Add/Edit Event forms and Add Seats dialog
 */
function Modal({ isOpen, title, onClose, children }: ModalProps): React.ReactElement | null {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      data-testid="modal-backdrop"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
          <h2 id="modal-title" className="text-xl font-semibold text-gray-900">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 transition-colors"
            aria-label="Close modal"
          >
            <svg
              className="w-6 h-6 text-gray-500"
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

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Props for AddSeatsForm component
 */
interface AddSeatsFormProps {
  eventName: string;
  onSubmit: (seats: number) => Promise<void>;
  onCancel: () => void;
}

/**
 * Form component for adding seats to an event
 */
function AddSeatsForm({ eventName, onSubmit, onCancel }: AddSeatsFormProps): React.ReactElement {
  const [seats, setSeats] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const seatsNum = parseInt(seats, 10);
    if (!seats || isNaN(seatsNum) || seatsNum < 1) {
      setError('Please enter a valid positive number');
      return;
    }

    if (!Number.isInteger(seatsNum)) {
      setError('Seats must be a whole number');
      return;
    }

    setLoading(true);
    try {
      await onSubmit(seatsNum);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-gray-600">
        Add additional seats to <span className="font-semibold">{eventName}</span>
      </p>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="seats" className="block text-sm font-medium text-gray-700 mb-1">
          Number of Seats to Add
        </label>
        <input
          type="number"
          id="seats"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          disabled={loading}
          min="1"
          step="1"
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          placeholder="e.g., 50"
          aria-invalid={!!error}
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            loading
              ? 'bg-green-400 text-white cursor-wait'
              : 'bg-green-600 text-white hover:bg-green-700'
          } disabled:opacity-50`}
        >
          {loading ? (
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
              Adding...
            </span>
          ) : (
            'Add Seats'
          )}
        </button>
      </div>
    </form>
  );
}

/**
 * AdminEventsPage component
 * Provides event management functionality for admin users
 *
 * **Validates: Requirements 18.1, 18.2, 18.3, 18.4, 18.5**
 * - 18.1: Display event management controls for admin
 * - 18.2: Form to add new events with all required fields
 * - 18.3: Form to edit existing events, pre-populated with current values
 * - 18.4: Prompt confirmation before delete
 * - 18.5: Form/button to add seats to an existing event
 */
export function AdminEventsPage(): React.ReactElement {
  // State for events list
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for modals
  const [showAddForm, setShowAddForm] = useState(false);
  const [editEvent, setEditEvent] = useState<Event | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<Event | null>(null);
  const [addSeatsEvent, setAddSeatsEvent] = useState<Event | null>(null);

  // State for toast notifications
  const [toast, setToast] = useState<ToastProps | null>(null);

  // State for form loading
  const [formLoading, setFormLoading] = useState(false);

  /**
   * Fetch all events from the API
   * Unlike the user dashboard, this fetches ALL events (not just upcoming)
   */
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Use search with no criteria to get all events
      const response = await eventApi.search({});
      setEvents(response.data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch events on component mount
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  /**
   * Show a toast notification
   */
  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({
      message,
      type,
      onClose: () => setToast(null),
    });
  }, []);

  /**
   * Handle creating a new event
   * Validates: Requirement 18.2
   */
  const handleCreate = useCallback(async (data: CreateEventDTO | UpdateEventDTO) => {
    setFormLoading(true);
    try {
      await eventApi.create(data as CreateEventDTO);
      setShowAddForm(false);
      showToast('Event created successfully', 'success');
      await fetchEvents();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create event';
      showToast(message, 'error');
      throw err; // Re-throw so form can handle it
    } finally {
      setFormLoading(false);
    }
  }, [fetchEvents, showToast]);

  /**
   * Handle updating an existing event
   * Validates: Requirement 18.3
   */
  const handleUpdate = useCallback(async (data: CreateEventDTO | UpdateEventDTO) => {
    if (!editEvent) return;
    
    setFormLoading(true);
    try {
      await eventApi.update(editEvent.id, data as UpdateEventDTO);
      setEditEvent(null);
      showToast('Event updated successfully', 'success');
      await fetchEvents();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update event';
      showToast(message, 'error');
      throw err; // Re-throw so form can handle it
    } finally {
      setFormLoading(false);
    }
  }, [editEvent, fetchEvents, showToast]);

  /**
   * Handle deleting an event
   * Validates: Requirement 18.4 - Confirmation before delete
   */
  const handleDelete = useCallback(async () => {
    if (!deleteEvent) return;

    try {
      await eventApi.delete(deleteEvent.id);
      setDeleteEvent(null);
      showToast('Event deleted successfully', 'success');
      await fetchEvents();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete event';
      showToast(message, 'error');
    }
  }, [deleteEvent, fetchEvents, showToast]);

  /**
   * Handle adding seats to an event
   * Validates: Requirement 18.5
   */
  const handleAddSeats = useCallback(async (seats: number) => {
    if (!addSeatsEvent) return;

    try {
      await eventApi.addSeats(addSeatsEvent.id, seats);
      setAddSeatsEvent(null);
      showToast(`${seats} seats added successfully`, 'success');
      await fetchEvents();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add seats';
      showToast(message, 'error');
      throw err; // Re-throw so form can handle it
    }
  }, [addSeatsEvent, fetchEvents, showToast]);

  // Render loading state
  if (loading && events.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Event Management</h1>
        </div>
        <div className="flex justify-center items-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
        </div>
      </div>
    );
  }

  // Render error state
  if (error && events.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Event Management</h1>
        </div>
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg">
          <p className="font-medium">Failed to load events</p>
          <p className="text-sm mt-1">{error}</p>
          <button
            onClick={fetchEvents}
            className="mt-3 px-4 py-2 bg-red-100 hover:bg-red-200 rounded-lg text-sm font-medium transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Add Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Event Management</h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full sm:w-auto px-4 py-3 sm:py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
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
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add Event
        </button>
      </div>

      {/* Events List */}
      {events.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 text-center">
          <svg
            className="w-16 h-16 mx-auto text-gray-300 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">No events yet</h2>
          <p className="text-gray-500 mb-4">Get started by creating your first event.</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-6 py-3 sm:py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors min-h-[44px]"
          >
            Create Event
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAdmin={true}
              onEdit={setEditEvent}
              onDelete={setDeleteEvent}
              onAddSeats={setAddSeatsEvent}
            />
          ))}
        </div>
      )}

      {/* Add Event Modal */}
      <Modal
        isOpen={showAddForm}
        title="Add New Event"
        onClose={() => setShowAddForm(false)}
      >
        <EventForm
          onSubmit={handleCreate}
          onCancel={() => setShowAddForm(false)}
          loading={formLoading}
        />
      </Modal>

      {/* Edit Event Modal */}
      <Modal
        isOpen={!!editEvent}
        title="Edit Event"
        onClose={() => setEditEvent(null)}
      >
        {editEvent && (
          <EventForm
            event={editEvent}
            onSubmit={handleUpdate}
            onCancel={() => setEditEvent(null)}
            loading={formLoading}
          />
        )}
      </Modal>

      {/* Add Seats Modal */}
      <Modal
        isOpen={!!addSeatsEvent}
        title="Add Seats"
        onClose={() => setAddSeatsEvent(null)}
      >
        {addSeatsEvent && (
          <AddSeatsForm
            eventName={addSeatsEvent.name}
            onSubmit={handleAddSeats}
            onCancel={() => setAddSeatsEvent(null)}
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteEvent}
        message={`Are you sure you want to delete "${deleteEvent?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteEvent(null)}
        variant="danger"
      />

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

export default AdminEventsPage;
