/**
 * Integration Tests for Event API Endpoints (Admin Protected)
 * 
 * These tests validate the full HTTP request/response cycle for event endpoints.
 * They use supertest to make HTTP requests to the Express app.
 * 
 * Requirements covered:
 * - 4.4: Reject non-admin user attempting to create event (403)
 * - 7.3: Reject non-admin user attempting to update event (403)
 * - 8.2: Reject non-admin user attempting to delete event (403)
 * - 10.2: Reject non-admin user attempting to add seats (403)
 * - 19.1: Return 401 Unauthorized when request lacks valid JWT token
 * - 19.2: Return 403 Forbidden when non-admin user accesses admin-only endpoint
 * 
 * Task: 4.19 Write integration tests for event endpoints (admin protected)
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

describe('Event API Endpoints (Admin Protected)', () => {
  // =========================================================================
  // Test Data Setup
  // =========================================================================
  
  // Valid event data for creation
  const validEventData = {
    eventCode: 'EVT-001',
    name: 'Summer Concert',
    venue: 'Central Park',
    category: 'concert',
    dateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days in future
    ticketPrice: 75.00,
    seatsAvailable: 500,
  };

  // Mock database row for a concert event
  const mockEventRow = {
    id: 'event-123',
    event_code: 'EVT-001',
    name: 'Summer Concert',
    venue: 'Central Park',
    category: 'concert',
    date_time: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    ticket_price: '75.00',
    seats_available: 500,
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Mock database row for a conference event
  const mockEventRow2 = {
    id: 'event-456',
    event_code: 'EVT-002',
    name: 'Tech Conference',
    venue: 'Convention Center',
    category: 'conference',
    date_time: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    ticket_price: '150.00',
    seats_available: 300,
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Mock database row for a sports event
  const mockSportsEventRow = {
    id: 'event-789',
    event_code: 'SPT-001',
    name: 'Championship Game',
    venue: 'Stadium',
    category: 'sports',
    date_time: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    ticket_price: '100.00',
    seats_available: 1000,
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Mock database row for a theatre event
  const mockTheatreEventRow = {
    id: 'event-101',
    event_code: 'THT-001',
    name: 'Broadway Musical',
    venue: 'Theatre District',
    category: 'theatre',
    date_time: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    ticket_price: '200.00',
    seats_available: 150,
    created_at: new Date(),
    updated_at: new Date(),
  };

  // Token generators for different user types
  const adminToken = generateToken({ userId: 'admin-123', role: 'admin' });
  const userToken = generateToken({ userId: 'user-123', role: 'user' });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // =========================================================================
  // POST /api/events (Create Event - Admin only)
  // =========================================================================
  describe('POST /api/events', () => {
    describe('Admin Creates Event Successfully', () => {
      it('should create event with valid data when admin authenticated', async () => {
        // Mock: Check for existing event code (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create event (return new event)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(validEventData)
          .expect('Content-Type', /json/)
          .expect(201);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('id');
        expect(response.body.data).toHaveProperty('eventCode', validEventData.eventCode);
        expect(response.body.data).toHaveProperty('name', validEventData.name);
        expect(response.body.data).toHaveProperty('venue', validEventData.venue);
        expect(response.body.data).toHaveProperty('category', validEventData.category);
        expect(response.body.data).toHaveProperty('ticketPrice');
        expect(response.body.data).toHaveProperty('seatsAvailable');
      });

      it('should return created event with all required fields', async () => {
        // Mock: Check for existing event code (none found)
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Create event
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(validEventData)
          .expect(201);

        const event = response.body.data;
        expect(event).toHaveProperty('id');
        expect(event).toHaveProperty('eventCode');
        expect(event).toHaveProperty('name');
        expect(event).toHaveProperty('venue');
        expect(event).toHaveProperty('category');
        expect(event).toHaveProperty('dateTime');
        expect(event).toHaveProperty('ticketPrice');
        expect(event).toHaveProperty('seatsAvailable');
      });
    });

    describe('Authorization Checks', () => {
      it('should return 403 when non-admin user attempts to create', async () => {
        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .send(validEventData)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('admin');
      });

      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .post('/api/events')
          .send(validEventData)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });

      it('should return 401 when invalid token provided', async () => {
        const response = await request(app)
          .post('/api/events')
          .set('Authorization', 'Bearer invalid-token-here')
          .send(validEventData)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });

    describe('Validation Errors (400)', () => {
      it('should return 400 for missing event code', async () => {
        const invalidData = { ...validEventData };
        delete (invalidData as Partial<typeof validEventData>).eventCode;

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('code');
      });

      it('should return 400 for missing name', async () => {
        const invalidData = { ...validEventData };
        delete (invalidData as Partial<typeof validEventData>).name;

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('name');
      });

      it('should return 400 for missing venue', async () => {
        const invalidData = { ...validEventData };
        delete (invalidData as Partial<typeof validEventData>).venue;

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('venue');
      });

      it('should return 400 for invalid category', async () => {
        const invalidData = { ...validEventData, category: 'invalid-category' };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('category');
      });

      it('should return 400 for missing dateTime', async () => {
        const invalidData = { ...validEventData };
        delete (invalidData as Partial<typeof validEventData>).dateTime;

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('date');
      });

      it('should return 400 for invalid ticket price (negative)', async () => {
        const invalidData = { ...validEventData, ticketPrice: -10 };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('price');
      });

      it('should return 400 for invalid ticket price (zero)', async () => {
        const invalidData = { ...validEventData, ticketPrice: 0 };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('price');
      });

      it('should return 400 for invalid seats available (negative)', async () => {
        const invalidData = { ...validEventData, seatsAvailable: -5 };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('seat');
      });

      it('should return 400 for invalid seats available (zero)', async () => {
        const invalidData = { ...validEventData, seatsAvailable: 0 };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('seat');
      });

      it('should return 400 for non-integer seats available', async () => {
        const invalidData = { ...validEventData, seatsAvailable: 10.5 };

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(invalidData)
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('seat');
      });
    });

    describe('Conflict Errors (409)', () => {
      it('should return 409 for duplicate event code', async () => {
        // Mock: Check for existing event code (found)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(validEventData)
          .expect('Content-Type', /json/)
          .expect(409);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'CONFLICT_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('code');
      });
    });
  });

  // =========================================================================
  // GET /api/events (List Events - Authenticated)
  // =========================================================================
  describe('GET /api/events', () => {
    describe('Successful Requests', () => {
      it('should return all upcoming events when authenticated', async () => {
        // Mock: findAllUpcoming returns events
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow, mockEventRow2] });

        const response = await request(app)
          .get('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(2);
      });

      it('should return events with all required fields', async () => {
        // Mock: findAllUpcoming returns events
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        const event = response.body.data[0];
        expect(event).toHaveProperty('id');
        expect(event).toHaveProperty('eventCode');
        expect(event).toHaveProperty('name');
        expect(event).toHaveProperty('venue');
        expect(event).toHaveProperty('category');
        expect(event).toHaveProperty('dateTime');
        expect(event).toHaveProperty('ticketPrice');
        expect(event).toHaveProperty('seatsAvailable');
      });

      it('should return empty array when no events exist', async () => {
        // Mock: No events found
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/events')
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(0);
      });

      it('should work for admin users as well', async () => {
        // Mock: findAllUpcoming returns events
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('Authentication Required', () => {
      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .get('/api/events')
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });

      it('should return 401 when invalid token provided', async () => {
        const response = await request(app)
          .get('/api/events')
          .set('Authorization', 'Bearer invalid-token')
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });
  });

  // =========================================================================
  // GET /api/events/search (Search Events - Authenticated)
  // =========================================================================
  describe('GET /api/events/search', () => {
    describe('Filter by Name (case-insensitive)', () => {
      it('should filter by name - exact match', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ name: 'Summer Concert' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('name', 'Summer Concert');
      });

      it('should filter by name - partial match', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ name: 'Summer' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by name - case-insensitive', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ name: 'summer concert' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('Filter by Venue', () => {
      it('should filter by venue', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ venue: 'Central Park' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('venue', 'Central Park');
      });

      it('should return empty when venue not found', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ venue: 'Non-Existent Venue' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveLength(0);
      });
    });

    describe('Filter by Category', () => {
      it('should filter by category - concert', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ category: 'concert' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('category', 'concert');
      });

      it('should filter by category - conference', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow2] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ category: 'conference' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('category', 'conference');
      });

      it('should filter by category - sports', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockSportsEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ category: 'sports' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('category', 'sports');
      });

      it('should filter by category - theatre', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockTheatreEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ category: 'theatre' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('category', 'theatre');
      });
    });

    describe('Filter by Date Range', () => {
      it('should filter by start date', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const startDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
        
        const response = await request(app)
          .get('/api/events/search')
          .query({ startDate })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by end date', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const endDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
        
        const response = await request(app)
          .get('/api/events/search')
          .query({ endDate })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by date range (start and end)', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const startDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
        const endDate = new Date(Date.now() + 50 * 24 * 60 * 60 * 1000).toISOString();
        
        const response = await request(app)
          .get('/api/events/search')
          .query({ startDate, endDate })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('Filter by Price Range', () => {
      it('should filter by minimum price', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow2] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ minPrice: 100 })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by maximum price', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ maxPrice: 100 })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should filter by price range (min and max)', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow, mockEventRow2] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ minPrice: 50, maxPrice: 200 })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });
    });

    describe('Combine Multiple Filters (AND logic)', () => {
      it('should combine name and category filters', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ name: 'Summer', category: 'concert' })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data[0]).toHaveProperty('name', 'Summer Concert');
        expect(response.body.data[0]).toHaveProperty('category', 'concert');
      });

      it('should combine venue and price range filters', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ venue: 'Central Park', minPrice: 50, maxPrice: 100 })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should combine category, date range, and price range filters', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const startDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
        const endDate = new Date(Date.now() + 50 * 24 * 60 * 60 * 1000).toISOString();

        const response = await request(app)
          .get('/api/events/search')
          .query({ 
            category: 'concert', 
            startDate, 
            endDate, 
            minPrice: 50, 
            maxPrice: 100 
          })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should return empty when no events match all filters', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .get('/api/events/search')
          .query({ 
            name: 'NonExistent', 
            category: 'sports', 
            minPrice: 1000 
          })
          .set('Authorization', `Bearer ${userToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveLength(0);
      });
    });

    describe('Authentication Required', () => {
      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .get('/api/events/search')
          .query({ name: 'Concert' })
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });
  });

  // =========================================================================
  // PUT /api/events/:id (Update Event - Admin only)
  // =========================================================================
  describe('PUT /api/events/:id', () => {
    const eventId = 'event-123';
    const updateData = {
      name: 'Updated Concert Name',
      ticketPrice: 100.00,
    };

    describe('Admin Updates Event Successfully', () => {
      it('should update event when admin authenticated', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update event (return updated event)
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            name: updateData.name,
            ticket_price: updateData.ticketPrice.toString(),
          }],
        });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(updateData)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('id', eventId);
        expect(response.body.data).toHaveProperty('name', updateData.name);
        expect(response.body.data).toHaveProperty('ticketPrice', updateData.ticketPrice);
      });

      it('should update event code successfully', async () => {
        const newEventCode = 'EVT-999';
        
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Check new event code doesn't exist
        mockQuery.mockResolvedValueOnce({ rows: [] });
        // Mock: Update event
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            event_code: newEventCode,
          }],
        });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ eventCode: newEventCode })
          .expect(200);

        expect(response.body.data).toHaveProperty('eventCode', newEventCode);
      });

      it('should update venue successfully', async () => {
        const newVenue = 'Madison Square Garden';
        
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update event
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            venue: newVenue,
          }],
        });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ venue: newVenue })
          .expect(200);

        expect(response.body.data).toHaveProperty('venue', newVenue);
      });

      it('should update category successfully', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update event
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            category: 'sports',
          }],
        });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ category: 'sports' })
          .expect(200);

        expect(response.body.data).toHaveProperty('category', 'sports');
      });
    });

    describe('Authorization Checks', () => {
      it('should return 403 when non-admin tries to update', async () => {
        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(updateData)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('admin');
      });

      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .send(updateData)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });

    describe('Not Found (404)', () => {
      it('should return 404 for non-existent event', async () => {
        // Mock: Find event by ID (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .put('/api/events/non-existent-id')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(updateData)
          .expect('Content-Type', /json/)
          .expect(404);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'NOT_FOUND_ERROR');
      });
    });

    describe('Conflict (409)', () => {
      it('should return 409 for duplicate event code', async () => {
        const existingEventCode = 'EVT-002';
        
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Check event code exists on another event
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow2] });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ eventCode: existingEventCode })
          .expect('Content-Type', /json/)
          .expect(409);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'CONFLICT_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('code');
      });
    });

    describe('Validation Errors (400)', () => {
      it('should return 400 for invalid category', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ category: 'invalid-category' })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for negative ticket price', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ticketPrice: -50 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for empty event code', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });

        const response = await request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ eventCode: '   ' })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });
    });
  });

  // =========================================================================
  // DELETE /api/events/:id (Delete Event - Admin only)
  // =========================================================================
  describe('DELETE /api/events/:id', () => {
    const eventId = 'event-123';

    describe('Admin Deletes Event Successfully', () => {
      it('should delete event when admin authenticated', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Delete event
        mockQuery.mockResolvedValueOnce({ rowCount: 1 });

        const response = await request(app)
          .delete(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('message');
        expect(response.body.message.toLowerCase()).toContain('deleted');
      });

      it('should return success confirmation message', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Delete event
        mockQuery.mockResolvedValueOnce({ rowCount: 1 });

        const response = await request(app)
          .delete(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('message');
        expect(typeof response.body.message).toBe('string');
      });
    });

    describe('Authorization Checks', () => {
      it('should return 403 when non-admin tries to delete', async () => {
        const response = await request(app)
          .delete(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${userToken}`)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('admin');
      });

      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .delete(`/api/events/${eventId}`)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });

    describe('Not Found (404)', () => {
      it('should return 404 for non-existent event', async () => {
        // Mock: Find event by ID (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .delete('/api/events/non-existent-id')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect('Content-Type', /json/)
          .expect(404);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'NOT_FOUND_ERROR');
      });
    });
  });

  // =========================================================================
  // POST /api/events/:id/add-seats (Add Seats - Admin only)
  // =========================================================================
  describe('POST /api/events/:id/add-seats', () => {
    const eventId = 'event-123';
    const addSeatsData = { seats: 50 };

    describe('Admin Adds Seats Successfully', () => {
      it('should add seats when admin authenticated', async () => {
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update seats (return updated event)
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            seats_available: mockEventRow.seats_available + addSeatsData.seats,
          }],
        });

        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send(addSeatsData)
          .expect('Content-Type', /json/)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('id', eventId);
        expect(response.body.data).toHaveProperty('seatsAvailable', 550); // 500 + 50
      });

      it('should return updated event with correct seat count', async () => {
        const seatsToAdd = 100;
        
        // Mock: Find event by ID (exists)
        mockQuery.mockResolvedValueOnce({ rows: [mockEventRow] });
        // Mock: Update seats
        mockQuery.mockResolvedValueOnce({
          rows: [{
            ...mockEventRow,
            seats_available: mockEventRow.seats_available + seatsToAdd,
          }],
        });

        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: seatsToAdd })
          .expect(200);

        expect(response.body.data.seatsAvailable).toBe(600); // 500 + 100
      });
    });

    describe('Authorization Checks', () => {
      it('should return 403 when non-admin tries to add seats', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(addSeatsData)
          .expect('Content-Type', /json/)
          .expect(403);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'FORBIDDEN_ERROR');
        expect(response.body.error.message.toLowerCase()).toContain('admin');
      });

      it('should return 401 when no authentication provided', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .send(addSeatsData)
          .expect('Content-Type', /json/)
          .expect(401);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'AUTHENTICATION_ERROR');
      });
    });

    describe('Not Found (404)', () => {
      it('should return 404 for non-existent event', async () => {
        // Mock: Find event by ID (not found)
        mockQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(app)
          .post('/api/events/non-existent-id/add-seats')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(addSeatsData)
          .expect('Content-Type', /json/)
          .expect(404);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'NOT_FOUND_ERROR');
      });
    });

    describe('Validation Errors (400)', () => {
      it('should return 400 for invalid seat count (zero)', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 0 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for invalid seat count (negative)', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: -10 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for invalid seat count (non-integer)', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 10.5 })
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });

      it('should return 400 for missing seats field', async () => {
        const response = await request(app)
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({})
          .expect('Content-Type', /json/)
          .expect(400);

        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
      });
    });
  });
});
