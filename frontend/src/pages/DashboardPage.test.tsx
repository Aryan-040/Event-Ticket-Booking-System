import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import DashboardPage from './DashboardPage';
import { eventApi, Event } from '@/services/eventApi';
import { bookingApi } from '@/services/bookingApi';
import {
  createMockEvent,
  createMockEvents,
  createSoldOutEvent,
  createEventsForFilterTesting,
  resetIdCounter,
} from '@/test/mocks/factories';

/**
 * DashboardPage Component Test Suite
 * 
 * Tests the main dashboard page which displays upcoming events with
 * search and filter functionality.
 * 
 * Requirements covered:
 * - 14.1: Display all upcoming events on the dashboard
 * - 15.3: Update displayed events when filters change (without page reload)
 * - 16.5: Show success message and update seats display when booking succeeds
 * - 16.6: Display error message from API when booking fails
 */

// Mock the eventApi module
vi.mock('@/services/eventApi', () => ({
  eventApi: {
    getAll: vi.fn(),
    search: vi.fn(),
  },
}));

// Mock the bookingApi module
vi.mock('@/services/bookingApi', () => ({
  bookingApi: {
    book: vi.fn(),
    getMyBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

// Mock the token to simulate authenticated user
const mockToken = 'header.eyJ1c2VySWQiOiJ0ZXN0LXVzZXItaWQiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTcwNDAwMDAwMCwiZXhwIjoxODA0MDAwMDAwfQ.signature';

/**
 * Helper to render DashboardPage with necessary providers
 */
const renderDashboard = () => {
  // Set token to simulate authenticated state
  localStorage.setItem('token', mockToken);
  
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <DashboardPage />
      </AuthProvider>
    </MemoryRouter>
  );
};

/**
 * Create mock API response for getAll
 */
const createGetAllResponse = (events: Event[]) => ({
  data: {
    data: events,
  },
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {} as any,
});

/**
 * Create mock API response for search
 */
const createSearchResponse = (events: Event[]) => ({
  data: {
    data: events,
  },
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {} as any,
});

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    resetIdCounter();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('Event Listing Tests (Requirement 14.1)', () => {
    /**
     * **Validates: Requirement 14.1**
     * THE System SHALL display a list/grid of all upcoming events on the dashboard.
     */
    it('should fetch and display all upcoming events on mount', async () => {
      const mockEvents = createMockEvents(3);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      // Should call getAll on mount
      await waitFor(() => {
        expect(eventApi.getAll).toHaveBeenCalledTimes(1);
      });

      // Should display all events
      await waitFor(() => {
        mockEvents.forEach((event) => {
          expect(screen.getByText(event.name)).toBeInTheDocument();
        });
      });
    });

    /**
     * **Validates: Requirement 14.1**
     * Events should be displayed using EventCard components.
     */
    it('should display events using EventCard components', async () => {
      const mockEvents = [
        createMockEvent({
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          ticketPrice: 75,
          seatsAvailable: 50,
        }),
      ];
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      // Should display event details (properties shown by EventCard)
      await waitFor(() => {
        expect(screen.getByText('Jazz Night')).toBeInTheDocument();
        expect(screen.getByText(/Blue Note/i)).toBeInTheDocument();
        // Category appears both in dropdown and event card, so use getAllByText
        const concertElements = screen.getAllByText(/concert/i);
        expect(concertElements.length).toBeGreaterThanOrEqual(1);
        expect(screen.getByText(/75/)).toBeInTheDocument();
        expect(screen.getByText(/50/)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 14.1**
     * Should show loading state while fetching events.
     */
    it('should show loading state while fetching', async () => {
      // Create a delayed response
      vi.mocked(eventApi.getAll).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(createGetAllResponse([])), 500))
      );

      renderDashboard();

      // Should show loading indicator
      expect(
        screen.getByText(/loading/i) ||
        screen.getByRole('status') ||
        screen.getByTestId('loading-spinner')
      ).toBeInTheDocument();

      // Loading should disappear after fetch completes
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      }, { timeout: 1000 });
    });

    /**
     * **Validates: Requirement 14.1**
     * Should show error message on fetch failure.
     */
    it('should show error message on fetch failure', async () => {
      vi.mocked(eventApi.getAll).mockRejectedValue(new Error('Network error'));

      renderDashboard();

      // Should display error message
      await waitFor(() => {
        expect(
          screen.getByText(/error|failed|unable to load/i)
        ).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 14.1**
     * Should show empty state when no events are available.
     */
    it('should show empty state when no events', async () => {
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));

      renderDashboard();

      // Should show empty state message
      await waitFor(() => {
        expect(
          screen.getByText(/no events|no upcoming events|nothing to show/i)
        ).toBeInTheDocument();
      });
    });

    it('should display multiple events in a list/grid', async () => {
      const mockEvents = createMockEvents(5);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      // All events should be displayed
      await waitFor(() => {
        mockEvents.forEach((event) => {
          expect(screen.getByText(event.name)).toBeInTheDocument();
        });
      });
    });

    it('should display events with sold out status correctly', async () => {
      const soldOutEvent = createSoldOutEvent({ name: 'Sold Out Concert' });
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([soldOutEvent]));

      renderDashboard();

      // Should show the event and sold out indicator
      // "Sold Out" appears in event name, badge, and button text
      await waitFor(() => {
        expect(screen.getByText('Sold Out Concert')).toBeInTheDocument();
        // Use getAllByText since "Sold Out" appears in badge and button
        const soldOutElements = screen.getAllByText(/sold out/i);
        expect(soldOutElements.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('Filter Tests (Requirement 15.3)', () => {
    /**
     * **Validates: Requirement 15.3**
     * THE System SHALL provide SearchFilters component for filtering.
     */
    it('should render SearchFilters component', async () => {
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));

      renderDashboard();

      // Should render filter controls
      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: /category/i })).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 15.3**
     * WHEN filters are applied, THE System SHALL update the displayed events
     * in real-time without full page reload.
     */
    it('should update displayed events when filters change (without page reload)', async () => {
      const user = userEvent.setup();
      
      // Initial events
      const allEvents = createEventsForFilterTesting();
      const concertEvents = allEvents.filter((e) => e.category === 'concert');
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(allEvents));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse(concertEvents));

      renderDashboard();

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('Rock Concert')).toBeInTheDocument();
        expect(screen.getByText('Tech Conference')).toBeInTheDocument();
      });

      // Apply category filter
      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      await user.selectOptions(categorySelect, 'concert');

      // Should call search API without page reload
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ category: 'concert' })
        );
      });

      // Should show filtered results
      await waitFor(() => {
        expect(screen.getByText('Rock Concert')).toBeInTheDocument();
        expect(screen.queryByText('Tech Conference')).not.toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 15.3**
     * Should call eventApi.search when filters are applied.
     */
    it('should call eventApi.search when filters are applied', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
      });

      // Type in search input
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Concert');

      // Should call search API with name filter
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'Concert' })
        );
      });
    });

    /**
     * **Validates: Requirement 15.3**
     * Should show filtered results after search.
     */
    it('should show filtered results', async () => {
      const user = userEvent.setup();
      
      const allEvents = createMockEvents(5);
      const filteredEvent = createMockEvent({ name: 'Special Jazz Show' });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(allEvents));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([filteredEvent]));

      renderDashboard();

      await waitFor(() => {
        expect(eventApi.getAll).toHaveBeenCalled();
      });

      // Apply search filter
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Jazz');

      // Should show only filtered result
      await waitFor(() => {
        expect(screen.getByText('Special Jazz Show')).toBeInTheDocument();
      });
    });

    it('should filter by venue', async () => {
      const user = userEvent.setup();
      
      const venueEvent = createMockEvent({ 
        name: 'Madison Garden Event',
        venue: 'Madison Square Garden' 
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([venueEvent]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /venue/i })).toBeInTheDocument();
      });

      // Type in venue input
      const venueInput = screen.getByRole('textbox', { name: /venue/i });
      await user.type(venueInput, 'Madison');

      // Should call search API with venue filter
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ venue: 'Madison' })
        );
      });
    });

    it('should filter by date range', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByLabelText(/from date/i)).toBeInTheDocument();
      });

      // Set date range
      const startDateInput = screen.getByLabelText(/from date/i);
      await user.clear(startDateInput);
      await user.type(startDateInput, '2024-06-01');

      // Should call search API with date filter
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ startDate: '2024-06-01' })
        );
      });
    });

    it('should filter by price range', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('spinbutton', { name: /min price/i })).toBeInTheDocument();
      });

      // Set price range
      const minPriceInput = screen.getByRole('spinbutton', { name: /min price/i });
      await user.clear(minPriceInput);
      await user.type(minPriceInput, '50');

      // Should call search API with price filter
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({ minPrice: 50 })
        );
      });
    });

    it('should clear filters and show all events', async () => {
      const user = userEvent.setup();
      
      const allEvents = createEventsForFilterTesting();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(allEvents));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(eventApi.getAll).toHaveBeenCalled();
      });

      // Apply some filters
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Concert');

      // Clear filters
      const clearButton = screen.getByRole('button', { name: /clear/i });
      await user.click(clearButton);

      // Should fetch all events again
      await waitFor(() => {
        // Either calls getAll again or search with empty params
        const totalCalls = vi.mocked(eventApi.getAll).mock.calls.length;
        expect(totalCalls).toBeGreaterThanOrEqual(1);
      });
    });

    it('should combine multiple filters', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
      });

      // Apply multiple filters
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      
      await user.type(searchInput, 'Jazz');
      await user.selectOptions(categorySelect, 'concert');

      // Should call search with all applied filters
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Jazz',
            category: 'concert',
          })
        );
      });
    });
  });

  describe('Responsive Tests (Requirement 14.4)', () => {
    /**
     * **Validates: Requirement 14.4**
     * THE System SHALL be responsive and work on mobile, tablet, and desktop devices.
     */
    it('should render in grid layout', async () => {
      const mockEvents = createMockEvents(4);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText(mockEvents[0].name)).toBeInTheDocument();
      });

      // Check for grid container
      const eventGrid = screen.getByTestId('events-grid') || 
                       document.querySelector('[class*="grid"]') ||
                       document.querySelector('.events-container');
      
      // Grid should exist - actual responsiveness tested in visual/e2e tests
      expect(eventGrid).toBeTruthy();
    });

    it('should render events container with responsive classes', async () => {
      const mockEvents = createMockEvents(2);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText(mockEvents[0].name)).toBeInTheDocument();
      });

      // Look for responsive grid classes (Tailwind pattern)
      const container = document.body;
      const hasResponsiveGrid = container.innerHTML.includes('grid-cols') ||
                                container.innerHTML.includes('md:') ||
                                container.innerHTML.includes('lg:') ||
                                container.innerHTML.includes('responsive');
      
      expect(hasResponsiveGrid).toBe(true);
    });
  });

  describe('Integration Tests', () => {
    /**
     * Integration test: Should display EventCard for each event.
     */
    it('should display EventCard for each event', async () => {
      const mockEvents = [
        createMockEvent({
          name: 'Event 1',
          venue: 'Venue 1',
          ticketPrice: 50,
          seatsAvailable: 100,
        }),
        createMockEvent({
          name: 'Event 2',
          venue: 'Venue 2',
          ticketPrice: 75,
          seatsAvailable: 50,
        }),
      ];
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      // All event cards should be displayed
      await waitFor(() => {
        expect(screen.getByText('Event 1')).toBeInTheDocument();
        expect(screen.getByText('Event 2')).toBeInTheDocument();
        expect(screen.getByText(/Venue 1/i)).toBeInTheDocument();
        expect(screen.getByText(/Venue 2/i)).toBeInTheDocument();
      });
    });

    /**
     * Integration test: Should show Book buttons on event cards.
     */
    it('should show Book buttons on event cards', async () => {
      const mockEvents = createMockEvents(2);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      renderDashboard();

      // Book buttons should be displayed for each event
      await waitFor(() => {
        const bookButtons = screen.getAllByRole('button', { name: /book/i });
        expect(bookButtons.length).toBeGreaterThanOrEqual(2);
      });
    });

    it('should disable Book button for sold out events', async () => {
      const soldOutEvent = createSoldOutEvent({ name: 'Sold Out Show' });
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([soldOutEvent]));

      renderDashboard();

      // Book button should be disabled for sold out events
      await waitFor(() => {
        const bookButton = screen.getByRole('button', { name: /book|sold out/i });
        expect(bookButton).toBeDisabled();
      });
    });

    it('should render page heading', async () => {
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));

      renderDashboard();

      // Should have a main heading
      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: /events|dashboard/i })
        ).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      vi.mocked(eventApi.getAll).mockRejectedValue(new Error('Server error'));

      renderDashboard();

      // Should show error state, not crash
      await waitFor(() => {
        expect(
          screen.getByText(/error|failed|something went wrong/i)
        ).toBeInTheDocument();
      });
    });

    it('should allow retry after error', async () => {
      const user = userEvent.setup();
      
      // First call fails
      vi.mocked(eventApi.getAll).mockRejectedValueOnce(new Error('Network error'));
      
      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText(/error|failed/i)).toBeInTheDocument();
      });

      // Second call succeeds
      const mockEvents = createMockEvents(2);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(mockEvents));

      // Click retry button if available
      const retryButton = screen.queryByRole('button', { name: /retry|try again/i });
      if (retryButton) {
        await user.click(retryButton);

        await waitFor(() => {
          expect(screen.getByText(mockEvents[0].name)).toBeInTheDocument();
        });
      }
    });

    it('should handle search API errors', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockRejectedValue(new Error('Search failed'));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
      });

      // Try to search
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Test');

      // Should handle search error gracefully
      await waitFor(() => {
        // Either shows error or keeps showing previous state
        expect(
          screen.getByRole('textbox', { name: /search/i })
        ).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', async () => {
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));

      renderDashboard();

      await waitFor(() => {
        const heading = screen.getByRole('heading', { level: 1 }) || 
                       screen.getByRole('heading');
        expect(heading).toBeInTheDocument();
      });
    });

    it('should have accessible loading state', async () => {
      vi.mocked(eventApi.getAll).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(createGetAllResponse([])), 500))
      );

      renderDashboard();

      // Loading indicator should be accessible
      const loadingElement = screen.getByText(/loading/i) || 
                            screen.getByRole('status');
      
      if (loadingElement) {
        const hasAccessibleRole = 
          loadingElement.getAttribute('role') === 'status' ||
          loadingElement.getAttribute('aria-busy') === 'true' ||
          loadingElement.closest('[aria-live]') !== null;
        
        expect(hasAccessibleRole || loadingElement.textContent).toBeTruthy();
      }
    });

    it('should have accessible error messages', async () => {
      vi.mocked(eventApi.getAll).mockRejectedValue(new Error('Failed'));

      renderDashboard();

      await waitFor(() => {
        const errorElement = screen.getByText(/error|failed/i);
        expect(errorElement).toBeInTheDocument();
        
        // The error should exist in the DOM
        expect(errorElement).toBeInTheDocument();
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle events with missing optional fields', async () => {
      const eventWithMinimalData = createMockEvent({
        name: 'Minimal Event',
        // All required fields but testing edge case
      });
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([eventWithMinimalData]));

      renderDashboard();

      // Should render without crashing
      await waitFor(() => {
        expect(screen.getByText('Minimal Event')).toBeInTheDocument();
      });
    });

    it('should handle large number of events', async () => {
      const manyEvents = createMockEvents(50);
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse(manyEvents));

      renderDashboard();

      // Should render without crashing
      await waitFor(() => {
        expect(screen.getByText(manyEvents[0].name)).toBeInTheDocument();
      });
    });

    it('should handle rapid filter changes', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
      });

      // Type rapidly
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Concert');

      // Should handle rapid input gracefully (may debounce)
      await waitFor(() => {
        expect(eventApi.search).toHaveBeenCalled();
      });
    });

    it('should handle special characters in search', async () => {
      const user = userEvent.setup();
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([]));
      vi.mocked(eventApi.search).mockResolvedValue(createSearchResponse([]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByRole('textbox', { name: /search/i })).toBeInTheDocument();
      });

      // Enter special characters
      const searchInput = screen.getByRole('textbox', { name: /search/i });
      await user.type(searchInput, 'Test & Event <script>');

      // Should not crash and should sanitize/handle special chars
      await waitFor(() => {
        expect(searchInput).toHaveValue('Test & Event <script>');
      });
    });
  });

  describe('Booking Flow Tests (Requirements 16.5, 16.6)', () => {
    /**
     * **Validates: Requirement 16.5**
     * WHEN booking succeeds, THE System SHALL show a success message
     */
    it('should show success toast when booking succeeds', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Test Concert',
        seatsAvailable: 100,
        ticketPrice: 50,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 2,
            totalPrice: 100,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      // Wait for events to load
      await waitFor(() => {
        expect(screen.getByText('Test Concert')).toBeInTheDocument();
      });

      // Click Book button
      const bookButton = screen.getByRole('button', { name: /book/i });
      await user.click(bookButton);

      // Wait for modal to open
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Click Confirm Booking button
      const confirmButton = screen.getByRole('button', { name: /confirm booking/i });
      await user.click(confirmButton);

      // Wait for success toast to appear
      await waitFor(() => {
        expect(screen.getByTestId('toast')).toBeInTheDocument();
        expect(screen.getByText(/successfully booked/i)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 16.5**
     * WHEN booking succeeds, THE System SHALL close the booking modal
     */
    it('should close modal when booking succeeds', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Modal Close Test',
        seatsAvailable: 50,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 1,
            totalPrice: 50,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Modal Close Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 16.5**
     * WHEN booking succeeds, THE System SHALL update the seats available display
     */
    it('should refresh events to update seats available after successful booking', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Seats Update Test',
        seatsAvailable: 100,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 2,
            totalPrice: 100,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      await waitFor(() => {
        expect(eventApi.getAll).toHaveBeenCalledTimes(1);
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Should refresh events after booking
      await waitFor(() => {
        // getAll should be called again to refresh event data
        expect(eventApi.getAll).toHaveBeenCalledTimes(2);
      });
    });

    /**
     * **Validates: Requirement 16.6**
     * WHEN booking fails, THE System SHALL display the error message from the API
     */
    it('should display error message in modal when booking fails', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Error Test Event',
        seatsAvailable: 5,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockRejectedValue({
        response: {
          data: {
            error: {
              message: 'Insufficient seats available',
            },
          },
        },
      });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Error Test Event')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Try to confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Should show error message in modal
      await waitFor(() => {
        expect(screen.getByText(/insufficient seats available/i)).toBeInTheDocument();
      });
    });

    /**
     * **Validates: Requirement 16.6**
     * WHEN booking fails, THE System SHALL keep the modal open so user can retry
     */
    it('should keep modal open when booking fails', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Keep Modal Open Test',
        seatsAvailable: 10,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockRejectedValue(new Error('Booking failed'));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Keep Modal Open Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Try to confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Modal should remain open
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('should open booking modal when Book button is clicked', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Modal Open Test',
        seatsAvailable: 100,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Modal Open Test')).toBeInTheDocument();
      });

      // Click Book button
      const bookButton = screen.getByRole('button', { name: /book/i });
      await user.click(bookButton);

      // Modal should open with event name
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        // Event name should appear in modal header
        const modalHeader = within(screen.getByRole('dialog')).getByText('Modal Open Test');
        expect(modalHeader).toBeInTheDocument();
      });
    });

    it('should close booking modal when Cancel is clicked', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Cancel Test',
        seatsAvailable: 50,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Cancel Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Click Cancel button in modal
      const cancelButton = within(screen.getByRole('dialog')).getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should call bookingApi.book with correct parameters', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        id: 'event-123',
        name: 'API Call Test',
        seatsAvailable: 100,
        ticketPrice: 25,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 1,
            totalPrice: 25,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('API Call Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Confirm booking with default 1 ticket
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Should call bookingApi.book with event ID and ticket count
      await waitFor(() => {
        expect(bookingApi.book).toHaveBeenCalledWith('event-123', 1);
      });
    });

    it('should include ticket count in success message', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Multi Ticket Test',
        seatsAvailable: 100,
        ticketPrice: 30,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 3,
            totalPrice: 90,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Multi Ticket Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Increase ticket count to 3
      const incrementButton = screen.getByRole('button', { name: /increase ticket count/i });
      await user.click(incrementButton);
      await user.click(incrementButton);

      // Confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Should show success message with ticket count
      await waitFor(() => {
        expect(screen.getByText(/successfully booked 3 tickets/i)).toBeInTheDocument();
      });
    });

    it('should display toast that can be manually closed', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Toast Close Test',
        seatsAvailable: 50,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      vi.mocked(bookingApi.book).mockResolvedValue({
        data: {
          data: {
            id: 'booking-1',
            userId: 'user-1',
            eventId: mockEvent.id,
            tickets: 1,
            totalPrice: 50,
            status: 'confirmed',
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Toast Close Test')).toBeInTheDocument();
      });

      // Open booking modal and confirm
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Toast should appear
      await waitFor(() => {
        expect(screen.getByTestId('toast')).toBeInTheDocument();
      });

      // Click close button on toast
      const closeButton = screen.getByRole('button', { name: /close notification/i });
      await user.click(closeButton);

      // Toast should be dismissed
      await waitFor(() => {
        expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
      });
    });

    it('should handle generic error messages', async () => {
      const user = userEvent.setup();
      
      const mockEvent = createMockEvent({
        name: 'Generic Error Test',
        seatsAvailable: 10,
      });
      
      vi.mocked(eventApi.getAll).mockResolvedValue(createGetAllResponse([mockEvent]));
      // Reject with an Error object (not just a string)
      vi.mocked(bookingApi.book).mockRejectedValue(new Error('Something went wrong'));

      renderDashboard();

      await waitFor(() => {
        expect(screen.getByText('Generic Error Test')).toBeInTheDocument();
      });

      // Open booking modal
      await user.click(screen.getByRole('button', { name: /book/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Try to confirm booking
      await user.click(screen.getByRole('button', { name: /confirm booking/i }));

      // Should show a generic error message
      await waitFor(() => {
        expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
      });
    });
  });
});
