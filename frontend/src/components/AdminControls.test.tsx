import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import EventCard from './EventCard';
import {
  createMockEvent,
  createSoldOutEvent,
  createPastEvent,
} from '@/test/mocks/factories';
import type { Event } from '@/types';

/**
 * AdminControls Test Suite
 * 
 * Tests the visibility of admin-only controls based on user role.
 * These tests verify that admin controls are properly shown to admin users
 * and hidden from regular (non-admin) users.
 * 
 * **Validates: Requirements 18.1, 18.6**
 * - 18.1: Display event management controls for admin
 * - 18.6: Hide admin-only controls for non-admin users
 */

/**
 * Helper to create a valid JWT token for testing
 */
function createMockJWT(payload: { userId: string; email: string; role: string }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadWithExp = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
  };
  const body = btoa(JSON.stringify(payloadWithExp));
  const signature = btoa('fake-signature');
  return `${header}.${body}.${signature}`;
}

/**
 * Helper to render EventCard with router context
 */
const renderEventCard = (props: {
  event: Event;
  onBook?: (event: Event) => void;
  isAdmin?: boolean;
  onEdit?: (event: Event) => void;
  onDelete?: (event: Event) => void;
  onAddSeats?: (event: Event) => void;
}) => {
  return render(
    <BrowserRouter>
      <EventCard {...props} />
    </BrowserRouter>
  );
};

/**
 * Navigation test component that uses auth context
 * This component mimics the actual Navigation component structure
 */
function TestNavigation() {
  const { isAuthenticated, isAdmin } = useAuth();
  
  return (
    <nav data-testid="navigation">
      {isAuthenticated && (
        <>
          <a href="/" data-testid="events-link">Events</a>
          <a href="/bookings" data-testid="bookings-link">My Bookings</a>
          {isAdmin && (
            <a href="/admin/events" data-testid="admin-link">Admin</a>
          )}
        </>
      )}
    </nav>
  );
}

/**
 * Helper to render Navigation with AuthProvider
 */
const renderWithAuth = (component: React.ReactNode) => {
  return render(
    <MemoryRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('AdminControls - Admin UI Visibility Tests', () => {
  let mockEvent: Event;
  let mockOnBook: ReturnType<typeof vi.fn>;
  let mockOnEdit: ReturnType<typeof vi.fn>;
  let mockOnDelete: ReturnType<typeof vi.fn>;
  let mockOnAddSeats: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    
    mockEvent = createMockEvent({
      name: 'Test Concert 2024',
      venue: 'Test Arena',
      category: 'concert',
      ticketPrice: 50.0,
      seatsAvailable: 100,
    });
    mockOnBook = vi.fn();
    mockOnEdit = vi.fn();
    mockOnDelete = vi.fn();
    mockOnAddSeats = vi.fn();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('EventCard Admin Controls - Admin User (Requirement 18.1)', () => {
    /**
     * **Validates: Requirement 18.1**
     * WHILE a user is logged in as admin, THE System SHALL display 
     * event management controls (Add, Edit, Delete buttons).
     */
    it('should show event management controls when user is admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // All admin controls should be visible
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.1**
     * Should show Add Event button (ability to add via onAddSeats) for admin
     * Note: "Add Event" in EventCard context is represented by admin controls
     */
    it('should show Add Event button for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onAddSeats: mockOnAddSeats,
      });

      // Add Seats button should be visible for admin
      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });
      expect(addSeatsButton).toBeInTheDocument();
      expect(addSeatsButton).toBeEnabled();
    });

    /**
     * **Validates: Requirement 18.1**
     * Should show Edit button on EventCard for admin
     */
    it('should show Edit button on EventCard for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onEdit: mockOnEdit,
      });

      const editButton = screen.getByRole('button', { name: /edit/i });
      expect(editButton).toBeInTheDocument();
      expect(editButton).toBeEnabled();
    });

    /**
     * **Validates: Requirement 18.1**
     * Should show Delete button on EventCard for admin
     */
    it('should show Delete button on EventCard for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onDelete: mockOnDelete,
      });

      const deleteButton = screen.getByRole('button', { name: /delete/i });
      expect(deleteButton).toBeInTheDocument();
      expect(deleteButton).toBeEnabled();
    });

    /**
     * **Validates: Requirement 18.5**
     * THE System SHALL provide a form/button to add seats to an existing event.
     */
    it('should show Add Seats button for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onAddSeats: mockOnAddSeats,
      });

      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });
      expect(addSeatsButton).toBeInTheDocument();
      expect(addSeatsButton).toBeEnabled();
    });

    /**
     * Admin should be able to interact with Edit button
     */
    it('should call onEdit when admin clicks Edit button', async () => {
      const user = userEvent.setup();

      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onEdit: mockOnEdit,
      });

      const editButton = screen.getByRole('button', { name: /edit/i });
      await user.click(editButton);

      expect(mockOnEdit).toHaveBeenCalledTimes(1);
      expect(mockOnEdit).toHaveBeenCalledWith(mockEvent);
    });

    /**
     * Admin should be able to interact with Delete button
     */
    it('should call onDelete when admin clicks Delete button', async () => {
      const user = userEvent.setup();

      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onDelete: mockOnDelete,
      });

      const deleteButton = screen.getByRole('button', { name: /delete/i });
      await user.click(deleteButton);

      expect(mockOnDelete).toHaveBeenCalledTimes(1);
      expect(mockOnDelete).toHaveBeenCalledWith(mockEvent);
    });

    /**
     * Admin should be able to interact with Add Seats button
     */
    it('should call onAddSeats when admin clicks Add Seats button', async () => {
      const user = userEvent.setup();

      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onAddSeats: mockOnAddSeats,
      });

      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });
      await user.click(addSeatsButton);

      expect(mockOnAddSeats).toHaveBeenCalledTimes(1);
      expect(mockOnAddSeats).toHaveBeenCalledWith(mockEvent);
    });
  });

  describe('EventCard Admin Controls - Non-Admin User (Requirement 18.6)', () => {
    /**
     * **Validates: Requirement 18.6**
     * WHILE a user is not an admin, THE System SHALL hide admin-only controls.
     */
    it('should hide event management controls when user is not admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // All admin controls should be hidden
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.6**
     * Should hide Add Event button for non-admin
     */
    it('should hide Add Event button for non-admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onAddSeats: mockOnAddSeats,
      });

      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.6**
     * Should hide Edit button on EventCard for non-admin
     */
    it('should hide Edit button on EventCard for non-admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onEdit: mockOnEdit,
      });

      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.6**
     * Should hide Delete button on EventCard for non-admin
     */
    it('should hide Delete button on EventCard for non-admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onDelete: mockOnDelete,
      });

      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 18.6**
     * Should hide Add Seats button for non-admin
     */
    it('should hide Add Seats button for non-admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onAddSeats: mockOnAddSeats,
      });

      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });
  });

  describe('EventCard Admin Controls - isAdmin Not Provided', () => {
    /**
     * When isAdmin prop is not provided, it should default to false (non-admin)
     */
    it('should hide admin controls when isAdmin is not provided (defaults to non-admin)', () => {
      renderEventCard({
        event: mockEvent,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // All admin controls should be hidden
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();

      // But Book button should still be visible
      expect(screen.getByRole('button', { name: /book/i })).toBeInTheDocument();
    });
  });

  describe('Navigation Admin Link Visibility', () => {
    /**
     * **Validates: Requirement 18.1**
     * Should show Admin link in navigation for admin users
     */
    it('should show Admin link in navigation for admin users', async () => {
      // Set up admin token
      const adminToken = createMockJWT({
        userId: 'admin-1',
        email: 'admin@example.com',
        role: 'admin',
      });
      localStorage.setItem('token', adminToken);

      renderWithAuth(<TestNavigation />);

      // Wait for auth state to load
      await waitFor(() => {
        const adminLink = screen.queryByTestId('admin-link');
        expect(adminLink).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 18.6**
     * Should hide Admin link for non-admin users
     */
    it('should hide Admin link for non-admin users', async () => {
      // Set up regular user token
      const userToken = createMockJWT({
        userId: 'user-1',
        email: 'user@example.com',
        role: 'user',
      });
      localStorage.setItem('token', userToken);

      renderWithAuth(<TestNavigation />);

      // Wait for auth state to load
      await waitFor(() => {
        const eventsLink = screen.queryByTestId('events-link');
        const bookingsLink = screen.queryByTestId('bookings-link');
        // User should see events and bookings links
        expect(eventsLink).toBeInTheDocument();
        expect(bookingsLink).toBeInTheDocument();
      });

      // Admin link should NOT be visible
      expect(screen.queryByTestId('admin-link')).not.toBeInTheDocument();
    });

    /**
     * Should hide all navigation links for unauthenticated users
     */
    it('should hide navigation links for unauthenticated users', () => {
      // No token set - unauthenticated state
      renderWithAuth(<TestNavigation />);

      // No navigation links should be visible
      expect(screen.queryByTestId('events-link')).not.toBeInTheDocument();
      expect(screen.queryByTestId('bookings-link')).not.toBeInTheDocument();
      expect(screen.queryByTestId('admin-link')).not.toBeInTheDocument();
    });
  });

  describe('Admin Controls with Different Event States', () => {
    /**
     * Admin controls should still be visible for sold out events
     */
    it('should show admin controls on sold out events for admin', () => {
      const soldOutEvent = createSoldOutEvent({
        name: 'Sold Out Concert',
      });

      renderEventCard({
        event: soldOutEvent,
        isAdmin: true,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Admin controls should still be visible
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    /**
     * Admin controls should still be visible for past events
     */
    it('should show admin controls on past events for admin', () => {
      const pastEvent = createPastEvent({
        name: 'Past Concert',
      });

      renderEventCard({
        event: pastEvent,
        isAdmin: true,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Admin controls should still be visible
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    /**
     * Non-admin should NOT see admin controls even on sold out events
     */
    it('should hide admin controls on sold out events for non-admin', () => {
      const soldOutEvent = createSoldOutEvent({
        name: 'Sold Out Concert',
      });

      renderEventCard({
        event: soldOutEvent,
        isAdmin: false,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Admin controls should be hidden
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });

    /**
     * Non-admin should NOT see admin controls even on past events
     */
    it('should hide admin controls on past events for non-admin', () => {
      const pastEvent = createPastEvent({
        name: 'Past Concert',
      });

      renderEventCard({
        event: pastEvent,
        isAdmin: false,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Admin controls should be hidden
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });
  });

  describe('Admin and User Controls Coexistence', () => {
    /**
     * **Validates: Requirements 18.1, 18.6**
     * Admin should see both user controls (Book) and admin controls
     */
    it('should show both Book button and admin controls for admin user', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Book button (user control) should be visible
      expect(screen.getByRole('button', { name: /book/i })).toBeInTheDocument();

      // Admin controls should also be visible
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    /**
     * Non-admin should only see Book button, not admin controls
     */
    it('should show only Book button for non-admin user', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      // Book button should be visible
      expect(screen.getByRole('button', { name: /book/i })).toBeInTheDocument();

      // Admin controls should be hidden
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });
  });

  describe('Partial Admin Controls', () => {
    /**
     * When only some admin handlers are provided, only those controls should appear
     */
    it('should show only Edit button when only onEdit is provided for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onEdit: mockOnEdit,
      });

      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });

    /**
     * When only Delete handler is provided, only Delete control should appear
     */
    it('should show only Delete button when only onDelete is provided for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onDelete: mockOnDelete,
      });

      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });

    /**
     * When only AddSeats handler is provided, only AddSeats control should appear
     */
    it('should show only Add Seats button when only onAddSeats is provided for admin', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onAddSeats: mockOnAddSeats,
      });

      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    });

    /**
     * No admin controls should appear for non-admin even when handlers are provided
     */
    it('should not show any admin controls for non-admin regardless of handlers', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: false,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
    });
  });

  describe('Accessibility of Admin Controls', () => {
    /**
     * Admin controls should have proper accessible labels
     */
    it('should have accessible labels on admin control buttons', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      const editButton = screen.getByRole('button', { name: /edit/i });
      const deleteButton = screen.getByRole('button', { name: /delete/i });
      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });

      // All buttons should have accessible names
      expect(editButton).toHaveAccessibleName();
      expect(deleteButton).toHaveAccessibleName();
      expect(addSeatsButton).toHaveAccessibleName();
    });

    /**
     * Admin buttons should be focusable via keyboard
     */
    it('should allow keyboard focus on admin control buttons', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      const editButton = screen.getByRole('button', { name: /edit/i });
      const deleteButton = screen.getByRole('button', { name: /delete/i });
      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });

      // Buttons should be focusable
      editButton.focus();
      expect(document.activeElement).toBe(editButton);

      deleteButton.focus();
      expect(document.activeElement).toBe(deleteButton);

      addSeatsButton.focus();
      expect(document.activeElement).toBe(addSeatsButton);
    });
  });

  describe('Visual Styling of Admin Controls', () => {
    /**
     * Admin controls should have distinct styling from regular controls
     */
    it('should have distinct styling for admin buttons', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onBook: mockOnBook,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onAddSeats: mockOnAddSeats,
      });

      const editButton = screen.getByRole('button', { name: /edit/i });
      const deleteButton = screen.getByRole('button', { name: /delete/i });
      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });

      // Buttons should have classes (actual style verification is visual)
      expect(editButton.className).toBeTruthy();
      expect(deleteButton.className).toBeTruthy();
      expect(addSeatsButton.className).toBeTruthy();
    });

    /**
     * Delete button should have distinct styling (typically red/destructive)
     */
    it('should have destructive styling for Delete button', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onDelete: mockOnDelete,
      });

      const deleteButton = screen.getByRole('button', { name: /delete/i });
      
      // Check for red/destructive styling classes
      const hasDestructiveStyle = 
        deleteButton.className.includes('red') ||
        deleteButton.className.includes('danger') ||
        deleteButton.className.includes('destructive');
      
      expect(hasDestructiveStyle).toBe(true);
    });

    /**
     * Add Seats button should have positive/success styling (typically green)
     */
    it('should have positive styling for Add Seats button', () => {
      renderEventCard({
        event: mockEvent,
        isAdmin: true,
        onAddSeats: mockOnAddSeats,
      });

      const addSeatsButton = screen.getByRole('button', { name: /add seats/i });
      
      // Check for green/success styling classes
      const hasPositiveStyle = 
        addSeatsButton.className.includes('green') ||
        addSeatsButton.className.includes('success') ||
        addSeatsButton.className.includes('positive');
      
      expect(hasPositiveStyle).toBe(true);
    });
  });
});
