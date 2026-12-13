/**
 * Tests to verify test utilities work correctly
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from './test-utils';
import {
  createMockUser,
  createMockAdmin,
  createMockEvent,
  createMockBooking,
  createMockBookingWithEvent,
  createPastEvent,
  createSoldOutEvent,
  createMockEvents,
  resetIdCounter,
} from './mocks';

describe('Test Utilities', () => {
  describe('Factory Functions', () => {
    it('should create a mock user with default values', () => {
      const user = createMockUser();
      expect(user.id).toBeDefined();
      expect(user.email).toContain('@example.com');
      expect(user.name).toBeDefined();
      expect(user.role).toBe('user');
      expect(user.createdAt).toBeDefined();
      expect(user.updatedAt).toBeDefined();
    });

    it('should create a mock user with custom values', () => {
      const user = createMockUser({
        email: 'custom@test.com',
        name: 'Custom Name',
      });
      expect(user.email).toBe('custom@test.com');
      expect(user.name).toBe('Custom Name');
      expect(user.role).toBe('user');
    });

    it('should create an admin user', () => {
      const admin = createMockAdmin();
      expect(admin.role).toBe('admin');
    });

    it('should create a mock event with future date', () => {
      const event = createMockEvent();
      const eventDate = new Date(event.dateTime);
      const now = new Date();
      expect(eventDate.getTime()).toBeGreaterThan(now.getTime());
      expect(event.seatsAvailable).toBe(100);
      expect(event.ticketPrice).toBe(50);
    });

    it('should create a past event', () => {
      const event = createPastEvent();
      const eventDate = new Date(event.dateTime);
      const now = new Date();
      expect(eventDate.getTime()).toBeLessThan(now.getTime());
    });

    it('should create a sold out event', () => {
      const event = createSoldOutEvent();
      expect(event.seatsAvailable).toBe(0);
    });

    it('should create a mock booking', () => {
      const booking = createMockBooking();
      expect(booking.id).toBeDefined();
      expect(booking.userId).toBeDefined();
      expect(booking.eventId).toBeDefined();
      expect(booking.tickets).toBe(2);
      expect(booking.status).toBe('confirmed');
    });

    it('should create a booking with event', () => {
      const bookingWithEvent = createMockBookingWithEvent(
        { tickets: 3 },
        { name: 'Test Concert' }
      );
      expect(bookingWithEvent.tickets).toBe(3);
      expect(bookingWithEvent.event.name).toBe('Test Concert');
      expect(bookingWithEvent.eventId).toBe(bookingWithEvent.event.id);
    });

    it('should create multiple events', () => {
      const events = createMockEvents(5);
      expect(events).toHaveLength(5);
      events.forEach((event) => {
        expect(event.id).toBeDefined();
        expect(event.name).toBeDefined();
      });
    });

    it('should reset ID counter for predictable tests', () => {
      resetIdCounter();
      const user1 = createMockUser();
      const user2 = createMockUser();
      expect(user1.id).toBe('test-id-1');
      expect(user2.id).toBe('test-id-2');
    });
  });

  describe('Custom Render', () => {
    it('should render a simple component with router context', () => {
      const TestComponent = () => <div data-testid="test">Hello World</div>;
      render(<TestComponent />);
      expect(screen.getByTestId('test')).toHaveTextContent('Hello World');
    });

    it('should render with memory router and initial entries', () => {
      const TestComponent = () => <div data-testid="test">Route Test</div>;
      render(<TestComponent />, {
        useMemoryRouter: true,
        initialEntries: ['/dashboard'],
      });
      expect(screen.getByTestId('test')).toHaveTextContent('Route Test');
    });
  });
});
