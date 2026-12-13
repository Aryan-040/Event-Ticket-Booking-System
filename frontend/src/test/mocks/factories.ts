import {
  User,
  Event,
  Booking,
  BookingWithEvent,
  EventCategory,
  BookingStatus,
} from '@/types';

/**
 * Factory functions for creating test data
 * These help create consistent, valid test objects
 */

let idCounter = 1;

/**
 * Generate a unique ID for test objects
 */
export function generateId(): string {
  return `test-id-${idCounter++}`;
}

/**
 * Reset the ID counter (useful in beforeEach)
 */
export function resetIdCounter(): void {
  idCounter = 1;
}

/**
 * Create a mock user with optional overrides
 */
export function createMockUser(overrides: Partial<User> = {}): User {
  const id = overrides.id || generateId();
  return {
    id,
    email: `user-${id}@example.com`,
    name: `Test User ${id}`,
    role: 'user',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create a mock admin user
 */
export function createMockAdmin(overrides: Partial<User> = {}): User {
  return createMockUser({ role: 'admin', ...overrides });
}

/**
 * Create a mock event with optional overrides
 */
export function createMockEvent(overrides: Partial<Event> = {}): Event {
  const id = overrides.id || generateId();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 7); // 7 days from now

  return {
    id,
    eventCode: `EVT-${id}`,
    name: `Test Event ${id}`,
    venue: `Test Venue ${id}`,
    category: 'concert' as EventCategory,
    dateTime: futureDate.toISOString(),
    ticketPrice: 50.0,
    seatsAvailable: 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create a past event (for testing event-ended scenarios)
 */
export function createPastEvent(overrides: Partial<Event> = {}): Event {
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 7); // 7 days ago

  return createMockEvent({
    dateTime: pastDate.toISOString(),
    ...overrides,
  });
}

/**
 * Create a sold-out event
 */
export function createSoldOutEvent(overrides: Partial<Event> = {}): Event {
  return createMockEvent({
    seatsAvailable: 0,
    ...overrides,
  });
}

/**
 * Create a mock booking with optional overrides
 */
export function createMockBooking(overrides: Partial<Booking> = {}): Booking {
  const id = overrides.id || generateId();
  return {
    id,
    userId: overrides.userId || generateId(),
    eventId: overrides.eventId || generateId(),
    tickets: 2,
    totalPrice: 100.0,
    status: 'confirmed' as BookingStatus,
    bookingDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Create a cancelled booking
 */
export function createCancelledBooking(
  overrides: Partial<Booking> = {}
): Booking {
  return createMockBooking({
    status: 'cancelled',
    ...overrides,
  });
}

/**
 * Create a booking with event details
 */
export function createMockBookingWithEvent(
  bookingOverrides: Partial<Booking> = {},
  eventOverrides: Partial<Event> = {}
): BookingWithEvent {
  const event = createMockEvent(eventOverrides);
  const booking = createMockBooking({
    eventId: event.id,
    totalPrice: event.ticketPrice * (bookingOverrides.tickets || 2),
    ...bookingOverrides,
  });

  return {
    ...booking,
    event,
  };
}

/**
 * Create multiple mock events
 */
export function createMockEvents(
  count: number,
  overrides: Partial<Event> = {}
): Event[] {
  return Array.from({ length: count }, () => createMockEvent(overrides));
}

/**
 * Create multiple mock bookings with events
 */
export function createMockBookingsWithEvents(
  count: number,
  userId: string
): BookingWithEvent[] {
  return Array.from({ length: count }, () =>
    createMockBookingWithEvent({ userId })
  );
}

/**
 * Create events with different categories for filter testing
 */
export function createEventsForFilterTesting(): Event[] {
  return [
    createMockEvent({ category: 'concert', name: 'Rock Concert' }),
    createMockEvent({ category: 'conference', name: 'Tech Conference' }),
    createMockEvent({ category: 'sports', name: 'Basketball Game' }),
    createMockEvent({ category: 'theatre', name: 'Broadway Show' }),
  ];
}
