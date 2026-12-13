/**
 * EventRepository Tests
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the EventRepository.
 * 
 * Requirements covered:
 * - 4.1: Create new event with valid data
 * - 4.2: Reject duplicate event code
 * - 5.1: Return all events whose date/time is in the future
 * 
 * Task: 4.1 - Write tests for EventRepository (create, findById, findByEventCode, findAllUpcoming)
 */

import { query } from '../config/database';
import {
  CreateEventData,
  EventRow,
  EventCategory,
} from '../models';

// Mock the database module
jest.mock('../config/database', () => ({
  query: jest.fn(),
}));

// Import the repository after mocking
// Note: This import will fail until the repository is implemented (Task 4.2)
import { EventRepository } from './event.repository';

describe('EventRepository', () => {
  let eventRepository: EventRepository;
  const mockQuery = query as jest.MockedFunction<typeof query>;

  beforeEach(() => {
    jest.clearAllMocks();
    eventRepository = new EventRepository();
  });

  // Helper to create a mock event row
  const createMockEventRow = (overrides: Partial<EventRow> = {}): EventRow => ({
    id: '123e4567-e89b-12d3-a456-426614174000',
    event_code: 'CONCERT-2024-001',
    name: 'Summer Music Festival',
    venue: 'Central Park Arena',
    category: 'concert' as EventCategory,
    date_time: new Date('2025-06-15T19:00:00Z'),
    ticket_price: '99.99',
    seats_available: 500,
    created_at: new Date('2024-01-01T00:00:00Z'),
    updated_at: new Date('2024-01-01T00:00:00Z'),
    ...overrides,
  });

  describe('create', () => {
    const createEventData: CreateEventData = {
      eventCode: 'CONCERT-2024-001',
      name: 'Summer Music Festival',
      venue: 'Central Park Arena',
      category: 'concert',
      dateTime: new Date('2025-06-15T19:00:00Z'),
      ticketPrice: 99.99,
      seatsAvailable: 500,
    };

    const mockEventRow = createMockEventRow();

    /**
     * Test: should create an event and return event data with id
     * Validates: Requirement 4.1
     */
    it('should create an event and return event data with id', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockEventRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.create(createEventData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO events'),
        expect.arrayContaining([
          createEventData.eventCode,
          createEventData.name,
          createEventData.venue,
          createEventData.category,
        ])
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(mockEventRow.id);
      expect(result.eventCode).toBe(mockEventRow.event_code);
      expect(result.name).toBe(mockEventRow.name);
      expect(result.venue).toBe(mockEventRow.venue);
      expect(result.category).toBe(mockEventRow.category);
      expect(result.dateTime).toEqual(mockEventRow.date_time);
      expect(result.ticketPrice).toBe(99.99);
      expect(result.seatsAvailable).toBe(mockEventRow.seats_available);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    /**
     * Test: should throw error for duplicate event code
     * Validates: Requirement 4.2
     */
    it('should throw error for duplicate event code', async () => {
      // Arrange - Simulate PostgreSQL unique constraint violation
      const duplicateError = new Error('duplicate key value violates unique constraint "events_event_code_key"');
      (duplicateError as Error & { code: string }).code = '23505'; // PostgreSQL unique violation code
      mockQuery.mockRejectedValueOnce(duplicateError);

      // Act & Assert
      await expect(eventRepository.create(createEventData)).rejects.toThrow();
    });

    /**
     * Test: should validate required fields
     * Validates: Requirement 4.3 (validation at repository level)
     */
    it('should validate required fields', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockEventRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.create(createEventData);

      // Assert - Verify all required fields are passed to the query
      const queryCall = mockQuery.mock.calls[0];
      const params = queryCall?.[1] as unknown[];

      expect(params).toContain(createEventData.eventCode);
      expect(params).toContain(createEventData.name);
      expect(params).toContain(createEventData.venue);
      expect(params).toContain(createEventData.category);
      expect(params).toContain(createEventData.ticketPrice);
      expect(params).toContain(createEventData.seatsAvailable);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
    });

    /**
     * Test: should handle different event categories
     * Validates: Requirement 4.5
     */
    it('should handle different event categories', async () => {
      const categories: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

      for (const category of categories) {
        jest.clearAllMocks();
        
        const categoryEventData: CreateEventData = {
          ...createEventData,
          category,
          eventCode: `${category.toUpperCase()}-001`,
        };

        const categoryEventRow = createMockEventRow({
          category,
          event_code: `${category.toUpperCase()}-001`,
        });

        mockQuery.mockResolvedValueOnce({
          rows: [categoryEventRow],
          rowCount: 1,
          command: 'INSERT',
          oid: 0,
          fields: [],
        });

        // Act
        const result = await eventRepository.create(categoryEventData);

        // Assert
        expect(result.category).toBe(category);
      }
    });

    /**
     * Test: should correctly convert ticket price from decimal
     */
    it('should correctly convert ticket price from decimal string', async () => {
      // Arrange
      const eventRowWithStringPrice = createMockEventRow({
        ticket_price: '149.50',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [eventRowWithStringPrice],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.create({
        ...createEventData,
        ticketPrice: 149.50,
      });

      // Assert
      expect(result.ticketPrice).toBe(149.50);
      expect(typeof result.ticketPrice).toBe('number');
    });
  });

  describe('findById', () => {
    const mockEventRow = createMockEventRow();

    /**
     * Test: should return event if exists
     */
    it('should return event if exists', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );

      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      expect(result!.id).toBe(mockEventRow.id);
      expect(result!.eventCode).toBe(mockEventRow.event_code);
      expect(result!.name).toBe(mockEventRow.name);
      expect(result!.venue).toBe(mockEventRow.venue);
      expect(result!.category).toBe(mockEventRow.category);
      expect(result!.dateTime).toEqual(mockEventRow.date_time);
      expect(result!.ticketPrice).toBe(99.99);
      expect(result!.seatsAvailable).toBe(mockEventRow.seats_available);
    });

    /**
     * Test: should return null if event doesn't exist
     */
    it('should return null if event doesn\'t exist', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findById('nonexistent-id');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['nonexistent-id']
      );
      expect(result).toBeNull();
    });

    /**
     * Test: should convert price from string to number
     */
    it('should convert price from string to number', async () => {
      // Arrange
      const eventRowWithStringPrice = createMockEventRow({
        ticket_price: '250.00',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [eventRowWithStringPrice],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(result).not.toBeNull();
      expect(result!.ticketPrice).toBe(250);
      expect(typeof result!.ticketPrice).toBe('number');
    });
  });

  describe('findByEventCode', () => {
    const mockEventRow = createMockEventRow();

    /**
     * Test: should return event if exists
     */
    it('should return event if exists', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findByEventCode('CONCERT-2024-001');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['CONCERT-2024-001']
      );

      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      expect(result!.eventCode).toBe('CONCERT-2024-001');
      expect(result!.id).toBe(mockEventRow.id);
      expect(result!.name).toBe(mockEventRow.name);
    });

    /**
     * Test: should return null if event code doesn't exist
     */
    it('should return null if event code doesn\'t exist', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findByEventCode('NONEXISTENT-CODE');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['NONEXISTENT-CODE']
      );
      expect(result).toBeNull();
    });

    /**
     * Test: should handle case-sensitive event codes
     */
    it('should handle case-sensitive event codes', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findByEventCode('concert-2024-001');

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['concert-2024-001']
      );
      expect(result).toBeNull();
    });
  });

  describe('findAllUpcoming', () => {
    /**
     * Test: should return only future events
     * Validates: Requirement 5.1
     */
    it('should return only future events', async () => {
      // Arrange
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30); // 30 days in the future

      const futureEventRow = createMockEventRow({
        id: 'future-event-id',
        date_time: futureDate,
        name: 'Future Concert',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [futureEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/SELECT.*FROM events.*WHERE.*date_time\s*>\s*(NOW\(\)|CURRENT_TIMESTAMP|\$1)/i),
        expect.anything()
      );

      expect(result).toHaveLength(1);
      expect(result[0]!.name).toBe('Future Concert');
      expect(result[0]!.dateTime.getTime()).toBeGreaterThan(Date.now());
    });

    /**
     * Test: should sort events by date ascending (soonest first)
     * Validates: Requirement 5.2
     */
    it('should sort events by date ascending (soonest first)', async () => {
      // Arrange
      const now = new Date();
      
      const event1Date = new Date(now);
      event1Date.setDate(event1Date.getDate() + 10); // 10 days from now
      
      const event2Date = new Date(now);
      event2Date.setDate(event2Date.getDate() + 5); // 5 days from now
      
      const event3Date = new Date(now);
      event3Date.setDate(event3Date.getDate() + 20); // 20 days from now

      // Events should be returned sorted by the query
      const sortedEventRows = [
        createMockEventRow({ id: 'event-2', date_time: event2Date, name: 'Event in 5 days' }),
        createMockEventRow({ id: 'event-1', date_time: event1Date, name: 'Event in 10 days' }),
        createMockEventRow({ id: 'event-3', date_time: event3Date, name: 'Event in 20 days' }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: sortedEventRows,
        rowCount: 3,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ORDER BY.*date_time.*ASC/i),
        expect.anything()
      );

      expect(result).toHaveLength(3);
      expect(result[0]!.name).toBe('Event in 5 days');
      expect(result[1]!.name).toBe('Event in 10 days');
      expect(result[2]!.name).toBe('Event in 20 days');

      // Verify sorting
      expect(result[0]!.dateTime.getTime()).toBeLessThan(result[1]!.dateTime.getTime());
      expect(result[1]!.dateTime.getTime()).toBeLessThan(result[2]!.dateTime.getTime());
    });

    /**
     * Test: should not return past events
     */
    it('should not return past events', async () => {
      // Arrange
      // The query should filter out past events
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/WHERE.*date_time\s*>/i),
        expect.anything()
      );
      expect(result).toHaveLength(0);
    });

    /**
     * Test: should return empty array when no upcoming events
     */
    it('should return empty array when no upcoming events', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });

    /**
     * Test: should return all event fields for upcoming events
     * Validates: Requirement 5.3
     */
    it('should return all event fields for upcoming events', async () => {
      // Arrange
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 15);

      const completeEventRow = createMockEventRow({
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [completeEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert - Verify all required fields are returned (Requirement 5.3)
      expect(result).toHaveLength(1);
      const event = result[0]!;

      expect(event.id).toBe(completeEventRow.id);
      expect(event.eventCode).toBe(completeEventRow.event_code);
      expect(event.name).toBe(completeEventRow.name);
      expect(event.venue).toBe(completeEventRow.venue);
      expect(event.category).toBe(completeEventRow.category);
      expect(event.dateTime).toEqual(completeEventRow.date_time);
      expect(event.ticketPrice).toBe(99.99); // Parsed from '99.99'
      expect(event.seatsAvailable).toBe(completeEventRow.seats_available);
      expect(event.createdAt).toEqual(completeEventRow.created_at);
      expect(event.updatedAt).toEqual(completeEventRow.updated_at);
    });

    /**
     * Test: should handle multiple upcoming events with different categories
     */
    it('should handle multiple upcoming events with different categories', async () => {
      // Arrange
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 10);

      const eventRows = [
        createMockEventRow({ id: 'concert-1', category: 'concert', date_time: futureDate }),
        createMockEventRow({ id: 'conference-1', category: 'conference', date_time: futureDate }),
        createMockEventRow({ id: 'sports-1', category: 'sports', date_time: futureDate }),
        createMockEventRow({ id: 'theatre-1', category: 'theatre', date_time: futureDate }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: eventRows,
        rowCount: 4,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert
      expect(result).toHaveLength(4);
      
      const categories = result.map(e => e.category);
      expect(categories).toContain('concert');
      expect(categories).toContain('conference');
      expect(categories).toContain('sports');
      expect(categories).toContain('theatre');
    });

    /**
     * Test: should handle events with zero seats available
     */
    it('should return events even with zero seats available (sold out)', async () => {
      // Arrange
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 5);

      const soldOutEventRow = createMockEventRow({
        date_time: futureDate,
        seats_available: 0,
        name: 'Sold Out Event',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [soldOutEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.findAllUpcoming();

      // Assert - Sold out events should still appear in upcoming list
      expect(result).toHaveLength(1);
      expect(result[0]!.seatsAvailable).toBe(0);
      expect(result[0]!.name).toBe('Sold Out Event');
    });
  });

  /**
   * Tests for search() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * They will FAIL until Task 4.4 implements the search method.
   * 
   * Requirements covered:
   * - 6.1: Return events whose name contains the search term (case-insensitive)
   * - 6.2: Return events at the specified venue
   * - 6.3: Return events in the specified category
   * - 6.4: Return events within that date range
   * - 6.5: Return events with ticket prices within that range
   * - 6.6: Return events matching all specified criteria (AND logic)
   * 
   * Task: 4.3 - Write tests for EventRepository search with criteria
   */
  describe('search', () => {
    // Helper to create future dates for testing
    const createFutureDate = (daysFromNow: number): Date => {
      const date = new Date();
      date.setDate(date.getDate() + daysFromNow);
      return date;
    };

    /**
     * Test: should return events matching name query (case-insensitive)
     * Validates: Requirement 6.1
     */
    it('should return events matching name query (case-insensitive)', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const matchingEventRow = createMockEventRow({
        id: 'event-1',
        name: 'Summer Music Festival',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [matchingEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act - search with lowercase "summer" should match "Summer Music Festival"
      const result = await eventRepository.search({ name: 'summer' });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ILIKE|LOWER/i), // Should use case-insensitive matching
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.name).toBe('Summer Music Festival');
    });

    /**
     * Test: should return events matching venue filter
     * Validates: Requirement 6.2
     */
    it('should return events matching venue filter', async () => {
      // Arrange
      const futureDate = createFutureDate(15);
      const venueEventRow = createMockEventRow({
        id: 'venue-event',
        venue: 'Madison Square Garden',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [venueEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ venue: 'Madison Square Garden' });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('venue'),
        expect.arrayContaining(['Madison Square Garden'])
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.venue).toBe('Madison Square Garden');
    });

    /**
     * Test: should return events matching category filter
     * Validates: Requirement 6.3
     */
    it('should return events matching category filter', async () => {
      // Arrange
      const futureDate = createFutureDate(20);
      const concertEventRows = [
        createMockEventRow({ id: 'concert-1', category: 'concert', date_time: futureDate }),
        createMockEventRow({ id: 'concert-2', category: 'concert', date_time: futureDate }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: concertEventRows,
        rowCount: 2,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ category: 'concert' });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('category'),
        expect.arrayContaining(['concert'])
      );
      expect(result).toHaveLength(2);
      expect(result.every(e => e.category === 'concert')).toBe(true);
    });

    /**
     * Test: should return events within date range (start date)
     * Validates: Requirement 6.4
     */
    it('should return events within date range (start date)', async () => {
      // Arrange
      const startDate = createFutureDate(5);
      const eventAfterStartDate = createFutureDate(10);
      
      const eventRow = createMockEventRow({
        id: 'future-event',
        date_time: eventAfterStartDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [eventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ startDate: startDate.toISOString() });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/date_time\s*>=?/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.dateTime.getTime()).toBeGreaterThanOrEqual(startDate.getTime());
    });

    /**
     * Test: should return events within date range (end date)
     * Validates: Requirement 6.4
     */
    it('should return events within date range (end date)', async () => {
      // Arrange
      const endDate = createFutureDate(30);
      const eventBeforeEndDate = createFutureDate(15);
      
      const eventRow = createMockEventRow({
        id: 'event-before-end',
        date_time: eventBeforeEndDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [eventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ endDate: endDate.toISOString() });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/date_time\s*<=?/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.dateTime.getTime()).toBeLessThanOrEqual(endDate.getTime());
    });

    /**
     * Test: should return events within date range (both start and end)
     * Validates: Requirement 6.4
     */
    it('should return events within date range (both start and end)', async () => {
      // Arrange
      const startDate = createFutureDate(5);
      const endDate = createFutureDate(25);
      const eventInRange = createFutureDate(15);
      
      const eventRow = createMockEventRow({
        id: 'event-in-range',
        date_time: eventInRange,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [eventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ 
        startDate: startDate.toISOString(), 
        endDate: endDate.toISOString() 
      });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      // Should have both date conditions
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/date_time/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.dateTime.getTime()).toBeGreaterThanOrEqual(startDate.getTime());
      expect(result[0]!.dateTime.getTime()).toBeLessThanOrEqual(endDate.getTime());
    });

    /**
     * Test: should return events within price range (min price)
     * Validates: Requirement 6.5
     */
    it('should return events within price range (min price)', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const expensiveEventRow = createMockEventRow({
        id: 'expensive-event',
        ticket_price: '150.00',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [expensiveEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ minPrice: 100 });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ticket_price\s*>=?/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.ticketPrice).toBeGreaterThanOrEqual(100);
    });

    /**
     * Test: should return events within price range (max price)
     * Validates: Requirement 6.5
     */
    it('should return events within price range (max price)', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const affordableEventRow = createMockEventRow({
        id: 'affordable-event',
        ticket_price: '50.00',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [affordableEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ maxPrice: 75 });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ticket_price\s*<=?/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.ticketPrice).toBeLessThanOrEqual(75);
    });

    /**
     * Test: should return events within price range (both min and max)
     * Validates: Requirement 6.5
     */
    it('should return events within price range (both min and max)', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const midPriceEventRow = createMockEventRow({
        id: 'mid-price-event',
        ticket_price: '75.00',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [midPriceEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ minPrice: 50, maxPrice: 100 });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      // Should have both price conditions
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ticket_price/i),
        expect.any(Array)
      );
      expect(result).toHaveLength(1);
      expect(result[0]!.ticketPrice).toBeGreaterThanOrEqual(50);
      expect(result[0]!.ticketPrice).toBeLessThanOrEqual(100);
    });

    /**
     * Test: should combine multiple criteria (AND logic)
     * Validates: Requirement 6.6
     */
    it('should combine multiple criteria (AND logic)', async () => {
      // Arrange
      const futureDate = createFutureDate(15);
      const matchingEventRow = createMockEventRow({
        id: 'matching-event',
        name: 'Rock Concert 2025',
        venue: 'Central Park Arena',
        category: 'concert',
        ticket_price: '75.00',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [matchingEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act - Apply multiple filters that should use AND logic
      const result = await eventRepository.search({
        name: 'rock',
        venue: 'Central Park Arena',
        category: 'concert',
        minPrice: 50,
        maxPrice: 100,
      });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      // Verify query contains all criteria
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      
      // SQL should contain conditions for all criteria (AND logic)
      expect(sql).toMatch(/name|ILIKE|LOWER/i); // Name search
      expect(sql).toMatch(/venue/i); // Venue filter
      expect(sql).toMatch(/category/i); // Category filter
      expect(sql).toMatch(/ticket_price/i); // Price filters
      
      // Result should match all criteria
      expect(result).toHaveLength(1);
      expect(result[0]!.name.toLowerCase()).toContain('rock');
      expect(result[0]!.venue).toBe('Central Park Arena');
      expect(result[0]!.category).toBe('concert');
      expect(result[0]!.ticketPrice).toBeGreaterThanOrEqual(50);
      expect(result[0]!.ticketPrice).toBeLessThanOrEqual(100);
    });

    /**
     * Test: should return empty array when no events match criteria
     */
    it('should return empty array when no events match criteria', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act - Search for something that doesn't exist
      const result = await eventRepository.search({ 
        name: 'nonexistent-event-xyz',
        category: 'theatre' 
      });

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });

    /**
     * Test: should only search upcoming events (not past events)
     * This ensures search results are filtered to future events
     */
    it('should only search upcoming events (not past events)', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const futureEventRow = createMockEventRow({
        id: 'future-event',
        name: 'Future Concert',
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [futureEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ name: 'concert' });

      // Assert - Query should include date_time > NOW() condition
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/date_time\s*>\s*(NOW\(\)|CURRENT_TIMESTAMP|\$\d+)/i),
        expect.any(Array)
      );
      
      // All results should be in the future
      expect(result).toHaveLength(1);
      expect(result[0]!.dateTime.getTime()).toBeGreaterThan(Date.now());
    });

    /**
     * Test: should handle empty search criteria (return all upcoming events)
     */
    it('should return all upcoming events when no criteria specified', async () => {
      // Arrange
      const futureDate = createFutureDate(10);
      const eventRows = [
        createMockEventRow({ id: 'event-1', date_time: futureDate }),
        createMockEventRow({ id: 'event-2', date_time: futureDate }),
        createMockEventRow({ id: 'event-3', date_time: futureDate }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: eventRows,
        rowCount: 3,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act - Empty search criteria
      const result = await eventRepository.search({});

      // Assert - Should return all upcoming events
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(result).toHaveLength(3);
    });

    /**
     * Test: should sort search results by date ascending (soonest first)
     */
    it('should sort search results by date ascending (soonest first)', async () => {
      // Arrange
      const event1Date = createFutureDate(20);
      const event2Date = createFutureDate(5);
      const event3Date = createFutureDate(10);

      // Events returned sorted by the query
      const sortedEventRows = [
        createMockEventRow({ id: 'event-2', date_time: event2Date, name: 'Event in 5 days' }),
        createMockEventRow({ id: 'event-3', date_time: event3Date, name: 'Event in 10 days' }),
        createMockEventRow({ id: 'event-1', date_time: event1Date, name: 'Event in 20 days' }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: sortedEventRows,
        rowCount: 3,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.search({ category: 'concert' });

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ORDER BY.*date_time.*ASC/i),
        expect.any(Array)
      );

      expect(result).toHaveLength(3);
      expect(result[0]!.dateTime.getTime()).toBeLessThan(result[1]!.dateTime.getTime());
      expect(result[1]!.dateTime.getTime()).toBeLessThan(result[2]!.dateTime.getTime());
    });
  });

  /**
   * Tests for update() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * They will FAIL until Task 4.6 implements the update method.
   * 
   * Requirements covered:
   * - 7.1: Update event and return the updated details
   * - 7.2: Reject updating event code to one that already exists
   * - 7.4: Return not found error for non-existent event
   * 
   * Task: 4.5 - Write tests for EventRepository update and delete
   */
  describe('update', () => {
    // Helper to create future dates for testing
    const createFutureDate = (daysFromNow: number): Date => {
      const date = new Date();
      date.setDate(date.getDate() + daysFromNow);
      return date;
    };

    /**
     * Test: should update event fields and return updated event
     * Validates: Requirement 7.1
     */
    it('should update event fields and return updated event', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(30);
      
      const updateData = {
        name: 'Updated Festival Name',
        venue: 'New Venue',
        ticketPrice: 149.99,
      };
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        name: 'Updated Festival Name',
        venue: 'New Venue',
        ticket_price: '149.99',
        date_time: futureDate,
        updated_at: new Date(), // updated_at should change
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.update(eventId, updateData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE events'),
        expect.any(Array)
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(eventId);
      expect(result.name).toBe('Updated Festival Name');
      expect(result.venue).toBe('New Venue');
      expect(result.ticketPrice).toBe(149.99);
    });

    /**
     * Test: should update only specified fields (partial update)
     * Validates: Requirement 7.1 (partial updates)
     */
    it('should update only specified fields (partial update)', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(20);
      
      // Only updating the name, other fields should remain unchanged
      const updateData = {
        name: 'Only Name Changed',
      };
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        name: 'Only Name Changed',
        venue: 'Central Park Arena', // unchanged
        ticket_price: '99.99', // unchanged
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.update(eventId, updateData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      // The SQL should only update the specified field
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      
      // SQL should contain SET clause with name field
      expect(sql).toMatch(/SET.*name/i);
      
      expect(result).toBeDefined();
      expect(result.name).toBe('Only Name Changed');
      // Other fields should retain their original values
      expect(result.venue).toBe('Central Park Arena');
      expect(result.ticketPrice).toBe(99.99);
    });

    /**
     * Test: should throw error when updating to duplicate event code
     * Validates: Requirement 7.2
     */
    it('should throw error when updating to duplicate event code', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const updateData = {
        eventCode: 'EXISTING-CODE', // This code exists on another event
      };

      // Simulate PostgreSQL unique constraint violation
      const duplicateError = new Error('duplicate key value violates unique constraint "events_event_code_key"');
      (duplicateError as Error & { code: string }).code = '23505'; // PostgreSQL unique violation code
      mockQuery.mockRejectedValueOnce(duplicateError);

      // Act & Assert
      await expect(eventRepository.update(eventId, updateData)).rejects.toThrow();
    });

    /**
     * Test: should throw NotFoundError for non-existent event
     * Validates: Requirement 7.4
     */
    it('should throw NotFoundError for non-existent event', async () => {
      // Arrange
      const nonExistentId = 'non-existent-event-id';
      const updateData = {
        name: 'New Name',
      };

      // Simulate no rows returned (event not found)
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act & Assert
      await expect(eventRepository.update(nonExistentId, updateData)).rejects.toThrow();
    });

    /**
     * Test: should update updated_at timestamp
     * Validates: Data integrity
     */
    it('should update updated_at timestamp', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(15);
      const originalCreatedAt = new Date('2024-01-01T00:00:00Z');
      const newUpdatedAt = new Date(); // Should be updated to current time
      
      const updateData = {
        name: 'Updated Name',
      };
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        name: 'Updated Name',
        date_time: futureDate,
        created_at: originalCreatedAt,
        updated_at: newUpdatedAt,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.update(eventId, updateData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      // The SQL should include updated_at = NOW() or similar
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      expect(sql).toMatch(/updated_at\s*=\s*(NOW\(\)|CURRENT_TIMESTAMP|\$\d+)/i);
      
      expect(result).toBeDefined();
      expect(result.createdAt).toEqual(originalCreatedAt); // created_at should NOT change
      expect(result.updatedAt.getTime()).toBeGreaterThanOrEqual(originalCreatedAt.getTime());
    });

    /**
     * Test: should handle updating all fields at once
     */
    it('should handle updating all fields at once', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const newDateTime = createFutureDate(60);
      
      const updateData = {
        eventCode: 'UPDATED-CODE-001',
        name: 'Completely Updated Event',
        venue: 'Brand New Venue',
        category: 'theatre' as EventCategory,
        dateTime: newDateTime,
        ticketPrice: 250.00,
        seatsAvailable: 1000,
      };
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        event_code: 'UPDATED-CODE-001',
        name: 'Completely Updated Event',
        venue: 'Brand New Venue',
        category: 'theatre',
        date_time: newDateTime,
        ticket_price: '250.00',
        seats_available: 1000,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.update(eventId, updateData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(result).toBeDefined();
      expect(result.eventCode).toBe('UPDATED-CODE-001');
      expect(result.name).toBe('Completely Updated Event');
      expect(result.venue).toBe('Brand New Venue');
      expect(result.category).toBe('theatre');
      expect(result.dateTime).toEqual(newDateTime);
      expect(result.ticketPrice).toBe(250.00);
      expect(result.seatsAvailable).toBe(1000);
    });

    /**
     * Test: should handle updating category to valid values
     */
    it('should handle updating category to valid values', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const categories: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

      for (const category of categories) {
        jest.clearAllMocks();
        
        const updateData = { category };
        
        const updatedEventRow = createMockEventRow({
          id: eventId,
          category,
        });

        mockQuery.mockResolvedValueOnce({
          rows: [updatedEventRow],
          rowCount: 1,
          command: 'UPDATE',
          oid: 0,
          fields: [],
        });

        // Act
        const result = await eventRepository.update(eventId, updateData);

        // Assert
        expect(result.category).toBe(category);
      }
    });
  });

  /**
   * Tests for delete() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * They will FAIL until Task 4.6 implements the delete method.
   * 
   * Requirements covered:
   * - 8.1: Remove the event and return success confirmation
   * - 8.3: Return not found error for non-existent event
   * 
   * Task: 4.5 - Write tests for EventRepository update and delete
   */
  describe('delete', () => {
    /**
     * Test: should delete event successfully
     * Validates: Requirement 8.1
     */
    it('should delete event successfully', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';

      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 1, // 1 row affected = successfully deleted
        command: 'DELETE',
        oid: 0,
        fields: [],
      });

      // Act & Assert - should not throw
      await expect(eventRepository.delete(eventId)).resolves.not.toThrow();

      // Verify correct SQL was executed
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM events'),
        expect.arrayContaining([eventId])
      );
    });

    /**
     * Test: should throw NotFoundError for non-existent event
     * Validates: Requirement 8.3
     */
    it('should throw NotFoundError for non-existent event', async () => {
      // Arrange
      const nonExistentId = 'non-existent-event-id';

      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0, // 0 rows affected = event not found
        command: 'DELETE',
        oid: 0,
        fields: [],
      });

      // Act & Assert
      await expect(eventRepository.delete(nonExistentId)).rejects.toThrow();
    });

    /**
     * Test: should actually remove event from database (findById returns null after delete)
     * Validates: Data integrity - ensures delete is permanent
     */
    it('should actually remove event from database (findById returns null after delete)', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';

      // First call: DELETE succeeds
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 1,
        command: 'DELETE',
        oid: 0,
        fields: [],
      });

      // Second call: findById returns null (event no longer exists)
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      await eventRepository.delete(eventId);
      const findResult = await eventRepository.findById(eventId);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(2);
      
      // First call should be DELETE
      expect(mockQuery).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('DELETE FROM events'),
        expect.arrayContaining([eventId])
      );
      
      // Second call should be SELECT
      expect(mockQuery).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('SELECT'),
        [eventId]
      );
      
      // Event should not be found after deletion
      expect(findResult).toBeNull();
    });

    /**
     * Test: should handle delete with valid UUID
     */
    it('should handle delete with valid UUID', async () => {
      // Arrange
      const validUUID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 1,
        command: 'DELETE',
        oid: 0,
        fields: [],
      });

      // Act
      await eventRepository.delete(validUUID);

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('DELETE'),
        [validUUID]
      );
    });

    /**
     * Test: should use WHERE clause with id parameter
     */
    it('should use WHERE clause with id parameter', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';

      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 1,
        command: 'DELETE',
        oid: 0,
        fields: [],
      });

      // Act
      await eventRepository.delete(eventId);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      const params = queryCall?.[1] as unknown[];
      
      // SQL should have WHERE id = $1
      expect(sql).toMatch(/WHERE.*id\s*=\s*\$1/i);
      expect(params).toContain(eventId);
    });
  });

  /**
   * Tests for updateSeats() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * They will FAIL until Task 4.8 implements the updateSeats method.
   * 
   * Requirements covered:
   * - 10.1: Increase the event's seats available by specified amount
   * - 9.1: Decrease seats available when booking (negative delta)
   * - 12.1: Return cancelled tickets to seats available (positive delta from cancel)
   * 
   * Method signature:
   * async updateSeats(id: string, delta: number): Promise<Event>
   * - delta can be positive (adding seats) or negative (booking/restoring)
   * 
   * Task: 4.7 - Write tests for EventRepository seat management (updateSeats)
   */
  describe('updateSeats', () => {
    // Helper to create future dates for testing
    const createFutureDate = (daysFromNow: number): Date => {
      const date = new Date();
      date.setDate(date.getDate() + daysFromNow);
      return date;
    };

    /**
     * Test: should update seats available and return updated event
     * Validates: Requirement 10.1
     */
    it('should update seats available and return updated event', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(30);
      const originalSeats = 100;
      const seatsToAdd = 50;
      const expectedNewSeats = originalSeats + seatsToAdd;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: expectedNewSeats,
        date_time: futureDate,
        updated_at: new Date(),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE events'),
        expect.any(Array)
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(eventId);
      expect(result.seatsAvailable).toBe(expectedNewSeats);
    });

    /**
     * Test: should increase seats when adding positive amount
     * Validates: Requirement 10.1 (admin adding seats)
     */
    it('should increase seats when adding positive amount', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(20);
      const originalSeats = 200;
      const seatsToAdd = 100; // Positive delta
      const expectedNewSeats = originalSeats + seatsToAdd;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: expectedNewSeats,
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      // Verify the SQL increments seats_available
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      
      // SQL should use: seats_available = seats_available + $1 (or similar)
      expect(sql).toMatch(/seats_available\s*=\s*seats_available\s*\+/i);
      
      expect(result.seatsAvailable).toBe(expectedNewSeats);
    });

    /**
     * Test: should decrease seats when subtracting (for bookings)
     * Validates: Requirement 9.1 (decrease seats when booking)
     */
    it('should decrease seats when subtracting (for bookings)', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(15);
      const originalSeats = 500;
      const seatsToDecrease = -5; // Negative delta for booking
      const expectedNewSeats = originalSeats + seatsToDecrease; // 495
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: expectedNewSeats,
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToDecrease);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(result.seatsAvailable).toBe(expectedNewSeats);
    });

    /**
     * Test: should throw NotFoundError for non-existent event
     * Validates: Requirement 10.3
     */
    it('should throw NotFoundError for non-existent event', async () => {
      // Arrange
      const nonExistentId = 'non-existent-event-id';
      const seatsToAdd = 50;

      // Simulate no rows returned (event not found)
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act & Assert
      await expect(eventRepository.updateSeats(nonExistentId, seatsToAdd)).rejects.toThrow();
    });

    /**
     * Test: should not allow negative seats available
     * Validates: Business rule - seats cannot go below zero
     */
    it('should not allow negative seats available', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const seatsToDecrease = -100; // Trying to decrease more than available

      // Simulate PostgreSQL constraint violation or no rows returned
      // This could be implemented via a CHECK constraint or WHERE clause
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act & Assert
      // Should throw an error (NotFoundError or ValidationError depending on implementation)
      await expect(eventRepository.updateSeats(eventId, seatsToDecrease)).rejects.toThrow();
    });

    /**
     * Test: should update updated_at timestamp
     * Validates: Data integrity
     */
    it('should update updated_at timestamp', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(25);
      const originalCreatedAt = new Date('2024-01-01T00:00:00Z');
      const newUpdatedAt = new Date();
      const seatsToAdd = 25;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: 525, // Original 500 + 25
        date_time: futureDate,
        created_at: originalCreatedAt,
        updated_at: newUpdatedAt,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      
      // The SQL should include updated_at = NOW() or similar
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      expect(sql).toMatch(/updated_at\s*=\s*(NOW\(\)|CURRENT_TIMESTAMP)/i);
      
      expect(result).toBeDefined();
      expect(result.createdAt).toEqual(originalCreatedAt); // created_at should NOT change
      expect(result.updatedAt.getTime()).toBeGreaterThanOrEqual(originalCreatedAt.getTime());
    });

    /**
     * Test: should handle adding zero seats (edge case)
     */
    it('should handle adding zero seats (no change)', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(10);
      const originalSeats = 500;
      const seatsToAdd = 0; // Zero delta - no change
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: originalSeats, // Should remain unchanged
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert
      expect(result.seatsAvailable).toBe(originalSeats);
    });

    /**
     * Test: should handle large positive delta
     */
    it('should handle large positive delta (high capacity increase)', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(60);
      const originalSeats = 1000;
      const seatsToAdd = 50000; // Large increase (stadium expansion)
      const expectedNewSeats = originalSeats + seatsToAdd;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: expectedNewSeats,
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert
      expect(result.seatsAvailable).toBe(expectedNewSeats);
    });

    /**
     * Test: should use atomic update (seats_available = seats_available + delta)
     * Validates: Concurrency safety
     */
    it('should use atomic update to prevent race conditions', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(20);
      const seatsToAdd = 10;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        seats_available: 510,
        date_time: futureDate,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert - SQL should use atomic increment/decrement
      const queryCall = mockQuery.mock.calls[0];
      const sql = queryCall?.[0] as string;
      
      // SQL should use: seats_available = seats_available + $param (atomic update)
      // NOT: seats_available = $value (which would have race condition)
      expect(sql).toMatch(/seats_available\s*=\s*seats_available\s*\+\s*\$/i);
    });

    /**
     * Test: should return complete Event object after update
     * Validates: Return value includes all event fields
     */
    it('should return complete Event object after update', async () => {
      // Arrange
      const eventId = '123e4567-e89b-12d3-a456-426614174000';
      const futureDate = createFutureDate(30);
      const seatsToAdd = 50;
      
      const updatedEventRow = createMockEventRow({
        id: eventId,
        event_code: 'CONCERT-2024-001',
        name: 'Summer Music Festival',
        venue: 'Central Park Arena',
        category: 'concert',
        date_time: futureDate,
        ticket_price: '99.99',
        seats_available: 550,
        created_at: new Date('2024-01-01T00:00:00Z'),
        updated_at: new Date(),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedEventRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await eventRepository.updateSeats(eventId, seatsToAdd);

      // Assert - Verify all fields are present in returned Event
      expect(result).toBeDefined();
      expect(result.id).toBe(eventId);
      expect(result.eventCode).toBe('CONCERT-2024-001');
      expect(result.name).toBe('Summer Music Festival');
      expect(result.venue).toBe('Central Park Arena');
      expect(result.category).toBe('concert');
      expect(result.dateTime).toEqual(futureDate);
      expect(result.ticketPrice).toBe(99.99);
      expect(result.seatsAvailable).toBe(550);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });
  });
});
