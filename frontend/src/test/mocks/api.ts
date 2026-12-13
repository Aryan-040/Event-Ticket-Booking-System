import { vi } from 'vitest';
import {
  User,
  Event,
  Booking,
  BookingWithEvent,
  AuthResponse,
  ApiError,
} from '@/types';

/**
 * Mock API response helpers
 * These help create consistent API responses for testing
 */

/**
 * Create a successful API response
 */
export function createSuccessResponse<T>(data: T, message?: string) {
  return {
    data: { data, message },
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {},
  };
}

/**
 * Create an error API response
 */
export function createErrorResponse(
  code: string,
  message: string,
  status: number = 400
) {
  const error = new Error(message) as Error & {
    response: { data: ApiError; status: number };
  };
  error.response = {
    data: {
      error: { code, message },
    },
    status,
  };
  return error;
}

/**
 * Create a 401 Unauthorized response
 */
export function createUnauthorizedResponse(
  message: string = 'Invalid credentials'
) {
  return createErrorResponse('AUTHENTICATION_ERROR', message, 401);
}

/**
 * Create a 403 Forbidden response
 */
export function createForbiddenResponse(message: string = 'Access denied') {
  return createErrorResponse('FORBIDDEN_ERROR', message, 403);
}

/**
 * Create a 404 Not Found response
 */
export function createNotFoundResponse(resource: string = 'Resource') {
  return createErrorResponse('NOT_FOUND_ERROR', `${resource} not found`, 404);
}

/**
 * Create a validation error response
 */
export function createValidationErrorResponse(message: string) {
  return createErrorResponse('VALIDATION_ERROR', message, 400);
}

/**
 * Create a conflict error response (e.g., duplicate email)
 */
export function createConflictResponse(message: string) {
  return createErrorResponse('CONFLICT_ERROR', message, 409);
}

/**
 * Mock axios instance for testing
 */
export function createMockAxiosInstance() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() },
    },
    defaults: {
      headers: {
        common: {},
      },
    },
  };
}

/**
 * Setup mock for successful login
 */
export function mockSuccessfulLogin(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  user: User,
  token: string = 'test-jwt-token'
) {
  const authResponse: AuthResponse = { token, user };
  mockAxios.post.mockResolvedValueOnce(createSuccessResponse(authResponse));
}

/**
 * Setup mock for failed login
 */
export function mockFailedLogin(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  message: string = 'Invalid credentials'
) {
  mockAxios.post.mockRejectedValueOnce(createUnauthorizedResponse(message));
}

/**
 * Setup mock for fetching events
 */
export function mockGetEvents(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  events: Event[]
) {
  mockAxios.get.mockResolvedValueOnce(createSuccessResponse(events));
}

/**
 * Setup mock for fetching user bookings
 */
export function mockGetBookings(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  bookings: BookingWithEvent[]
) {
  mockAxios.get.mockResolvedValueOnce(createSuccessResponse(bookings));
}

/**
 * Setup mock for creating a booking
 */
export function mockCreateBooking(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  booking: Booking
) {
  mockAxios.post.mockResolvedValueOnce(createSuccessResponse(booking));
}

/**
 * Setup mock for failed booking (e.g., insufficient seats)
 */
export function mockFailedBooking(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  message: string = 'Insufficient seats available'
) {
  mockAxios.post.mockRejectedValueOnce(createValidationErrorResponse(message));
}

/**
 * Setup mock for cancelling a booking
 */
export function mockCancelBooking(
  mockAxios: ReturnType<typeof createMockAxiosInstance>,
  booking: Booking
) {
  mockAxios.post.mockResolvedValueOnce(
    createSuccessResponse({ ...booking, status: 'cancelled' })
  );
}

/**
 * Reset all mocks on a mock axios instance
 */
export function resetMockAxios(
  mockAxios: ReturnType<typeof createMockAxiosInstance>
) {
  mockAxios.get.mockReset();
  mockAxios.post.mockReset();
  mockAxios.put.mockReset();
  mockAxios.delete.mockReset();
  mockAxios.patch.mockReset();
}
