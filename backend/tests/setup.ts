/**
 * Jest Test Setup File
 * 
 * This file runs before each test file and provides:
 * - Environment variable configuration for testing
 * - Database mock utilities
 * - Global test helpers
 * - Cleanup utilities
 */

// Set test environment variables before any imports
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';
process.env.JWT_EXPIRES_IN = '1h';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/event_booking_test';

/**
 * Mock database pool for unit tests
 * This prevents actual database connections during unit tests
 */
export const mockPool = {
  query: jest.fn(),
  connect: jest.fn(),
  end: jest.fn(),
};

/**
 * Mock database client for transaction tests
 */
export const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

/**
 * Reset all mocks before each test
 */
beforeEach(() => {
  jest.clearAllMocks();
});

/**
 * Clean up after all tests
 */
afterAll(async () => {
  // Ensure all timers are cleared
  jest.useRealTimers();
  
  // Allow any pending promises to resolve
  await new Promise(resolve => setImmediate(resolve));
});

/**
 * Global test helpers
 */

/**
 * Creates a mock Express request object
 */
export function createMockRequest(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    user: undefined,
    ...overrides,
  };
}

/**
 * Creates a mock Express response object with jest spy functions
 */
export function createMockResponse(): Record<string, jest.Mock | unknown> {
  const res: Record<string, jest.Mock | unknown> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.sendStatus = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);
  return res;
}

/**
 * Creates a mock Express next function
 */
export function createMockNext(): jest.Mock {
  return jest.fn();
}

/**
 * Test data generators
 */

/**
 * Generates a valid test user data object
 */
export function generateTestUser(overrides: Partial<{
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}> = {}) {
  return {
    id: 'test-user-id-' + Math.random().toString(36).substring(7),
    email: `test${Math.random().toString(36).substring(7)}@example.com`,
    name: 'Test User',
    role: 'user' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Generates a valid test event data object
 */
export function generateTestEvent(overrides: Partial<{
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}> = {}) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30); // 30 days in the future
  
  return {
    id: 'test-event-id-' + Math.random().toString(36).substring(7),
    eventCode: 'EVT-' + Math.random().toString(36).substring(7).toUpperCase(),
    name: 'Test Event',
    venue: 'Test Venue',
    category: 'concert' as const,
    dateTime: futureDate,
    ticketPrice: 50.00,
    seatsAvailable: 100,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Generates a valid test booking data object
 */
export function generateTestBooking(overrides: Partial<{
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookingDate: Date;
}> = {}) {
  return {
    id: 'test-booking-id-' + Math.random().toString(36).substring(7),
    userId: 'test-user-id',
    eventId: 'test-event-id',
    tickets: 2,
    totalPrice: 100.00,
    status: 'confirmed' as const,
    bookingDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Utility to wait for a specified time (useful for async tests)
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Extend Jest matchers (optional custom matchers can be added here)
 */
expect.extend({
  /**
   * Custom matcher to check if a value is a valid UUID
   */
  toBeValidUUID(received: string) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const pass = uuidRegex.test(received);
    
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid UUID`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid UUID`,
        pass: false,
      };
    }
  },
});

// Extend Jest's expect types for custom matchers
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace jest {
    interface Matchers<R> {
      toBeValidUUID(): R;
    }
  }
}
