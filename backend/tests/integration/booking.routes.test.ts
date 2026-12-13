/**
 * Integration Tests for Booking API Endpoints
 * 
 * These tests validate the full HTTP request/response cycle for booking endpoints.
 * They use supertest to make HTTP requests to the Express app.
 * 
 * Requirements covered:
 * - 9.1: Create booking endpoint - book tickets with valid count
 * - 9.2: Reject ticket count less than 1
 * - 9.3: Reject ticket count exceeding seats available
 * - 9.4: Reject non-integer ticket count
 * - 9.5: Reject booking for past events
 * - 11.1: Get user bookings endpoint
 * - 11.2: Include event details in bookings
 * - 11.3: Return bookings sorted by booking date descending
 * - 12.1: Cancel booking endpoint - cancel and return tickets
 * - 12.2: Reject cancellation by non-owner
 * - 12.3: Reject cancellation for past events
 * - 12.4: Reject cancellation of already cancelled booking
 * - 12.5: Return 404 for non-existent booking
 * - 19.1: Return 401 without authentication
 */

import request from 'supertest';
import app from '../../src/app';
import { generateToken } from '../../src/utils/jwt';

// Mock the database query function
jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  getPool: jest.fn(),
}));

// Import the mocked query function
import { query } from '../../src/config/database';

const mockQuery = query as jest.Mock;

describe('Booking API Endpoints', () => {
  // Test data
  const mockUserId = 'user-123';
  const mockEventId = 'event-456';
  const mockBookingId = 'booking-789';
  const mockOtherUserId = 'other-user-999';

  // Future date for upcoming event (30 days from now)
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 30);

  // Past date for past event
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 1);

  const mockEventRow = {
    id: mockEventId,
    event_code: 'EVT-001',
    name: 'Test Concert',
    venue: 'Test Stadium',
    category: 'concert',
    date_time: futureDate,
    ticket_price: '50.00',
    seats_available: 100,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockPastEventRow = {
    ...mockEventRow,
    id: 'past-event-123',
    date_time: pastDate,
  };

  const mockBookingRow = {
    id: mockBookingId,
    user_id: mockUserId,
    event_id: mockEventId,
    tickets: 2,
    total_price: '100.00',
    status: 'confirmed',
    booking_date: new Date(),
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockBookingWithEventRow = {
    ...mockBookingRow,
    event_code: mockEventRow.event_code,
    event_name: mockEventRow.name,
    venue: mockEventRow.venue,
    category: mockEventRow.category,
    date_time: mockEventRow.date_time,
    ticket_price: mockEventRow.ticket_price,
    seats_available: mockEventRow.seats_available,
    event_created_at: mockEventRow.created_at,
    event_updated_at: mockEventRow.updated_at,
  };

  // Helper to generate authenticated token
  const generateUserToken = () => generateToken({ userId: mockUserId, role: 'user' });
  const generateOtherUserToken = () => generateToken({ userId: mockOtherUserId, role: 'user' });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // =========================================================================
  // POST /api/events/:id/book - Book Tickets
  // =========================================================================
  describe('POST /api/events/:id/book', () => {
    describe('Successful Booking', () => {
      it('should create booking with valid ticket count (authenticated) (201)', async () => {
        const userToken = generateUserToken();

        // Mock: Find event by ID (exists, has seats, future date)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update seats (decrease by ticket count)
        mockQuery.mockResolvedValueOnce({ rows: [{ ...mockEventRow, seats_available: 98 }] });
        // Mock: Create booking
        mockQuery.mockResolvedValueOnce({ rows: [mockBookingRow] });

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 })
          .expect('Content-Type', /json/)
          .expect(201);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('id');
        expect(response.body.data).toHaveProperty('userId');
        expect(response.body.data).toHaveProperty('eventId', mockEventId);
        expect(response.body.data).toHaveProperty('tickets', 2);
        expect(response.body.data).toHaveProperty('totalPrice', 100);
        expect(response.body.data).toHaveProperty('status', 'confirmed');
      });

      it('should calculate total price correctly (ticket price × tickets)', async () => {
        const userToken = generateUserToken();
        const eventWithHighPrice = { ...mockEventRow, ticket_price: '75.50' };

        // Mock: Find event
        mockQuery.mockResolvedValueOnce({ rows: [eventWithHighPrice] });
        // Mock: Update seats
        mockQuery.mockResolvedValueOnce({ rows: [{ ...eventWithHighPrice, seats_available: 97 }] });
        // Mock: Create booking with calculated price
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockBookingRow,
            tickets: 3,
            total_price: '226.50', // 75.50 * 3
          }],
        });

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 3 })
          .expect(201);

        expect(response.body.data.totalPrice).toBe(226.5);
      });
    });

    describe('Validation Errors', () => {
      it('should return 400 for ticket count less than 1', async () => {
        const userToken = generateUserToken();

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 0 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/ticket|at least 1/i);
      });

      it('should return 400 for negative ticket count', async () => {
        const userToken = generateUserToken();

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: -5 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for non-integer ticket count (decimal)', async () => {
        const userToken = generateUserToken();

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2.5 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/integer|whole number/i);
      });

      it('should return 400 when tickets exceed available seats', async () => {
        const userToken = generateUserToken();
        const eventWithLimitedSeats = { ...mockEventRow, seats_available: 5 };

        // Mock: Find event (only 5 seats available)
        mockQuery.mockResolvedValueOnce({ rows: [eventWithLimitedSeats] });

        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 10 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/insufficient|not enough|seats/i);
      });

      it('should return 400 for past event', async () => {
        const userToken = generateUserToken();

        // Mock: Find event (past date)
        mockQuery.mockResolvedValueOnce({ rows: [mockPastEventRow] });

        const response = await request(app)
          .post(`/api/events/${mockPastEventRow.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/past|already|occurred|passed/i);
      });
    });

    describe('Not Found Errors', () => {
      it('should return 404 for non-existent event', async () => {
        const userToken = generateUserToken();

        // Mock: Find event (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .post('/api/events/non-existent-id/book')
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 2 })
          .expect('Content-Type', /json/)
          .expect(404);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'NOT_FOUND_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('event');
      });
    });

    describe('Authentication Errors', () => {
      it('should return 401 without authentication', async () => {
        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .send({ tickets: 2 })
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });

      it('should return 401 with invalid token', async () => {
        const response = await request(app)
          .post(`/api/events/${mockEventId}/book`)
          .set('Authorization', 'Bearer invalid-token')
          .send({ tickets: 2 })
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });
  });

  // =========================================================================
  // GET /api/bookings/me - Get User Bookings
  // =========================================================================
  describe('GET /api/bookings/me', () => {
    describe('Successful Retrieval', () => {
      it('should return all bookings for authenticated user', async () => {
        const userToken = generateUserToken();

        // Mock: Find bookings by user ID with event details
        mockQuery.mockResolvedValueOnce({
          rows: [
            mockBookingWithEventRow,
            {
              ...mockBookingWithEventRow,
              id: 'booking-2',
              tickets: 4,
              total_price: '200.00',
            },
          ],
        });

        const response = await request(app)
          .get('/api/bookings/me')
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(2);
      });

      it('should return bookings with event details', async () => {
        const userToken = generateUserToken();

        // Mock: Find bookings with event details
        mockQuery.mockResolvedValueOnce({ rows: [mockBookingWithEventRow] });

        const response = await request(app)
          .get('/api/bookings/me')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        const booking = response.body.data[0];
        
        expect(booking).toHaveProperty('id');
        expect(booking).toHaveProperty('tickets');
        expect(booking).toHaveProperty('totalPrice');
        expect(booking).toHaveProperty('status');
        expect(booking).toHaveProperty('bookingDate');
        
        // Event details should be included
        expect(booking).toHaveProperty('event');
        expect(booking.event).toHaveProperty('name');
        expect(booking.event).toHaveProperty('venue');
        expect(booking.event).toHaveProperty('dateTime');
        expect(booking.event).toHaveProperty('eventCode');
      });

      it('should return empty array when no bookings exist', async () => {
        const userToken = generateUserToken();

        // Mock: Find bookings (empty)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/bookings/me')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(0);
      });

      it('should return bookings sorted by booking date descending (most recent first)', async () => {
        const userToken = generateUserToken();

        const olderBookingDate = new Date('2024-01-01');
        const newerBookingDate = new Date('2024-06-15');

        // Mock: Find bookings (already sorted by DB query)
        mockQuery.mockResolvedValueOnce({
          rows: [
            { ...mockBookingWithEventRow, id: 'booking-newer', booking_date: newerBookingDate },
            { ...mockBookingWithEventRow, id: 'booking-older', booking_date: olderBookingDate },
          ],
        });

        const response = await request(app)
          .get('/api/bookings/me')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body.data).toHaveLength(2);
        expect(response.body.data[0].id).toBe('booking-newer');
        expect(response.body.data[1].id).toBe('booking-older');
      });
    });

    describe('Authentication Errors', () => {
      it('should return 401 without authentication', async () => {
        const response = await request(app)
          .get('/api/bookings/me')
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });

      it('should return 401 with invalid token', async () => {
        const response = await request(app)
          .get('/api/bookings/me')
          .set('Authorization', 'Bearer invalid-token')
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });
  });

  // =========================================================================
  // POST /api/bookings/:id/cancel - Cancel Booking
  // =========================================================================
  describe('POST /api/bookings/:id/cancel', () => {
    describe('Successful Cancellation', () => {
      it('should cancel booking and return tickets (owner, authenticated)', async () => {
        const userToken = generateUserToken();

        // Mock: Find booking by ID (confirmed, owned by user)
        mockQuery.mockResolvedValueOnce({ rows: [mockBookingRow] });
        // Mock: Find event (future date)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update seats (increase by ticket count) - happens before status update
        mockQuery.mockResolvedValueOnce({
          rows: [{ ...mockEventRow, seats_available: 102 }],
        });
        // Mock: Update booking status to cancelled
        mockQuery.mockResolvedValueOnce({
          rows: [{ ...mockBookingRow, status: 'cancelled' }],
        });

        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('id', mockBookingId);
        expect(response.body.data).toHaveProperty('status', 'cancelled');
      });

      it('should return cancelled booking with updated status', async () => {
        const userToken = generateUserToken();

        // Mock: Find booking
        mockQuery.mockResolvedValueOnce({ rows: [mockBookingRow] });
        // Mock: Find event
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update seats - happens before status update
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update status
        mockQuery.mockResolvedValueOnce({
          rows: [{ ...mockBookingRow, status: 'cancelled', updated_at: new Date() }],
        });

        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body.data.status).toBe('cancelled');
        expect(response.body.data.tickets).toBe(mockBookingRow.tickets);
      });
    });

    describe('Authorization Errors', () => {
      it('should return 403 for non-owner', async () => {
        const otherUserToken = generateOtherUserToken();

        // Mock: Find booking (owned by different user)
        mockQuery.mockResolvedValueOnce({ rows: [mockBookingRow] });

        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/own|belong|access/i);
      });
    });

    describe('Validation Errors', () => {
      it('should return 400 for already cancelled booking', async () => {
        const userToken = generateUserToken();
        const cancelledBookingRow = { ...mockBookingRow, status: 'cancelled' };

        // Mock: Find booking (already cancelled)
        mockQuery.mockResolvedValueOnce({ rows: [cancelledBookingRow] });

        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/already|cancelled/i);
      });

      it('should return 400 for past event', async () => {
        const userToken = generateUserToken();
        const bookingForPastEvent = { ...mockBookingRow, event_id: mockPastEventRow.id };

        // Mock: Find booking
        mockQuery.mockResolvedValueOnce({ rows: [bookingForPastEvent] });
        // Mock: Find event (past date)
        mockQuery.mockResolvedValueOnce({ rows: [mockPastEventRow] });

        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toMatch(/past|already|started|occurred/i);
      });
    });

    describe('Not Found Errors', () => {
      it('should return 404 for non-existent booking', async () => {
        const userToken = generateUserToken();

        // Mock: Find booking (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .post('/api/bookings/non-existent-id/cancel')
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(404);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'NOT_FOUND_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('booking');
      });
    });

    describe('Authentication Errors', () => {
      it('should return 401 without authentication', async () => {
        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });

      it('should return 401 with invalid token', async () => {
        const response = await request(app)
          .post(`/api/bookings/${mockBookingId}/cancel`)
          .set('Authorization', 'Bearer invalid-token')
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });
  });
});
