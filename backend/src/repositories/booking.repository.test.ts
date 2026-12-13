/**
 * BookingRepository Tests
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the BookingRepository.
 * 
 * Requirements covered:
 * - 9.6: Store each booking with booking ID, user ID, event ID, number of tickets, total price, booking date/time, and status
 * - 11.1: Return all bookings made by a user
 * - 11.3: Return bookings sorted by booking date/time descending (most recent first)
 * 
 * Task: 5.1 - Write tests for BookingRepository (create, findById, findByUserId)
 */

import { query } from '../config/database';
import {
  CreateBookingData,
  BookingRow,
  BookingWithEventRow,
  EventCategory,
  BookingWithEvent,
} from '../models';

// Mock the database module
jest.mock('../config/database', () => ({
  query: jest.fn(),
}));

// Import the repository after mocking
// Note: This import will fail until the repository is implemented (Task 5.2)
import { BookingRepository } from './booking.repository';

describe('BookingRepository', () => {
  let bookingRepository: BookingRepository;
  const mockQuery = query as jest.MockedFunction<typeof query>;

  beforeEach(() => {
    jest.clearAllMocks();
    bookingRepository = new BookingRepository();
  });

  // Helper to create a mock booking row
  const createMockBookingRow = (overrides: Partial<BookingRow> = {}): BookingRow => ({
    id: '123e4567-e89b-12d3-a456-426614174000',
    user_id: 'user-123',
    event_id: 'event-456',
    tickets: 2,
    total_price: '199.98',
    status: 'confirmed',
    booking_date: new Date('2024-01-15T10:30:00Z'),
    created_at: new Date('2024-01-15T10:30:00Z'),
    updated_at: new Date('2024-01-15T10:30:00Z'),
    ...overrides,
  });

  // Helper to create a mock booking row with event data
  const createMockBookingWithEventRow = (overrides: Partial<BookingWithEventRow> = {}): BookingWithEventRow => ({
    id: '123e4567-e89b-12d3-a456-426614174000',
    user_id: 'user-123',
    event_id: 'event-456',
    tickets: 2,
    total_price: '199.98',
    status: 'confirmed',
    booking_date: new Date('2024-01-15T10:30:00Z'),
    created_at: new Date('2024-01-15T10:30:00Z'),
    updated_at: new Date('2024-01-15T10:30:00Z'),
    // Event fields
    event_code: 'CONCERT-2024-001',
    event_name: 'Summer Music Festival',
    venue: 'Central Park Arena',
    category: 'concert' as EventCategory,
    date_time: new Date('2025-06-15T19:00:00Z'),
    ticket_price: '99.99',
    seats_available: 500,
    event_created_at: new Date('2024-01-01T00:00:00Z'),
    event_updated_at: new Date('2024-01-01T00:00:00Z'),
    ...overrides,
  });

  describe('create', () => {
    const createBookingData: CreateBookingData = {
      userId: 'user-123',
      eventId: 'event-456',
      tickets: 2,
      totalPrice: 199.98,
    };

    const mockBookingRow = createMockBookingRow();

    /**
     * Test: should create a booking and return it with generated ID
     * Validates: Requirement 9.6
     */
    it('should create a booking and return it with generated ID', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockBookingRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(createBookingData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO bookings'),
        expect.any(Array)
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(mockBookingRow.id);
      expect(result.id).toBeDefined();
      expect(typeof result.id).toBe('string');
    });

    /**
     * Test: should create booking with correct user ID, event ID, tickets, total price
     * Validates: Requirement 9.6
     */
    it('should create booking with correct user ID, event ID, tickets, total price', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockBookingRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(createBookingData);

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO bookings'),
        expect.arrayContaining([
          createBookingData.userId,
          createBookingData.eventId,
          createBookingData.tickets,
          createBookingData.totalPrice,
        ])
      );

      expect(result.userId).toBe(mockBookingRow.user_id);
      expect(result.eventId).toBe(mockBookingRow.event_id);
      expect(result.tickets).toBe(mockBookingRow.tickets);
      expect(result.totalPrice).toBe(199.98);
    });

    /**
     * Test: should set booking status to 'confirmed' by default
     * Validates: Requirement 9.6
     */
    it('should set booking status to \'confirmed\' by default', async () => {
      // Arrange
      const bookingRowConfirmed = createMockBookingRow({ status: 'confirmed' });
      mockQuery.mockResolvedValueOnce({
        rows: [bookingRowConfirmed],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(createBookingData);

      // Assert
      expect(result.status).toBe('confirmed');
    });

    /**
     * Test: should set bookingDate to current timestamp
     * Validates: Requirement 9.6
     */
    it('should set bookingDate to current timestamp', async () => {
      // Arrange
      const now = new Date();
      const bookingRowWithDate = createMockBookingRow({ booking_date: now });
      mockQuery.mockResolvedValueOnce({
        rows: [bookingRowWithDate],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(createBookingData);

      // Assert
      expect(result.bookingDate).toBeInstanceOf(Date);
      expect(result.bookingDate).toEqual(now);
    });

    /**
     * Test: should set createdAt and updatedAt timestamps
     * Validates: Requirement 9.6
     */
    it('should set createdAt and updatedAt timestamps', async () => {
      // Arrange
      const now = new Date();
      const bookingRowWithTimestamps = createMockBookingRow({
        created_at: now,
        updated_at: now,
      });
      mockQuery.mockResolvedValueOnce({
        rows: [bookingRowWithTimestamps],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(createBookingData);

      // Assert
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
      expect(result.createdAt).toEqual(now);
      expect(result.updatedAt).toEqual(now);
    });

    /**
     * Test: should handle custom status when provided
     */
    it('should handle custom status when provided', async () => {
      // Arrange
      const bookingDataWithStatus: CreateBookingData = {
        ...createBookingData,
        status: 'cancelled',
      };
      const cancelledBookingRow = createMockBookingRow({ status: 'cancelled' });
      mockQuery.mockResolvedValueOnce({
        rows: [cancelledBookingRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create(bookingDataWithStatus);

      // Assert
      expect(result.status).toBe('cancelled');
    });

    /**
     * Test: should correctly convert total price from decimal string
     */
    it('should correctly convert total price from decimal string', async () => {
      // Arrange
      const bookingRowWithStringPrice = createMockBookingRow({
        total_price: '349.50',
      });
      mockQuery.mockResolvedValueOnce({
        rows: [bookingRowWithStringPrice],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.create({
        ...createBookingData,
        totalPrice: 349.50,
      });

      // Assert
      expect(result.totalPrice).toBe(349.50);
      expect(typeof result.totalPrice).toBe('number');
    });
  });

  describe('findById', () => {
    const mockBookingRow = createMockBookingRow();

    /**
     * Test: should return booking when found by ID
     */
    it('should return booking when found by ID', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockBookingRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );

      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      expect(result!.id).toBe(mockBookingRow.id);
    });

    /**
     * Test: should return null when booking not found
     */
    it('should return null when booking not found', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findById('nonexistent-id');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['nonexistent-id']
      );
      expect(result).toBeNull();
    });

    /**
     * Test: should include all booking fields (id, userId, eventId, tickets, totalPrice, status, bookingDate, createdAt, updatedAt)
     */
    it('should include all booking fields (id, userId, eventId, tickets, totalPrice, status, bookingDate, createdAt, updatedAt)', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockBookingRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(result).not.toBeNull();
      expect(result!.id).toBe(mockBookingRow.id);
      expect(result!.userId).toBe(mockBookingRow.user_id);
      expect(result!.eventId).toBe(mockBookingRow.event_id);
      expect(result!.tickets).toBe(mockBookingRow.tickets);
      expect(result!.totalPrice).toBe(199.98);
      expect(result!.status).toBe(mockBookingRow.status);
      expect(result!.bookingDate).toEqual(mockBookingRow.booking_date);
      expect(result!.createdAt).toEqual(mockBookingRow.created_at);
      expect(result!.updatedAt).toEqual(mockBookingRow.updated_at);
    });

    /**
     * Test: should convert total price from string to number
     */
    it('should convert total price from string to number', async () => {
      // Arrange
      const bookingRowWithStringPrice = createMockBookingRow({
        total_price: '450.00',
      });
      mockQuery.mockResolvedValueOnce({
        rows: [bookingRowWithStringPrice],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(result).not.toBeNull();
      expect(result!.totalPrice).toBe(450);
      expect(typeof result!.totalPrice).toBe('number');
    });
  });

  describe('findByUserId', () => {
    /**
     * Test: should return all bookings for a user
     * Validates: Requirement 11.1
     */
    it('should return all bookings for a user', async () => {
      // Arrange
      const mockBookingRows = [
        createMockBookingWithEventRow({ id: 'booking-1' }),
        createMockBookingWithEventRow({ id: 'booking-2' }),
        createMockBookingWithEventRow({ id: 'booking-3' }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: mockBookingRows,
        rowCount: 3,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['user-123']
      );

      expect(result).toHaveLength(3);
      expect(result[0]!.id).toBe('booking-1');
      expect(result[1]!.id).toBe('booking-2');
      expect(result[2]!.id).toBe('booking-3');
    });

    /**
     * Test: should return empty array when user has no bookings
     */
    it('should return empty array when user has no bookings', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-with-no-bookings');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['user-with-no-bookings']
      );
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
      expect(Array.isArray(result)).toBe(true);
    });

    /**
     * Test: should include event details in each booking (BookingWithEvent type)
     * Validates: Requirement 11.2
     */
    it('should include event details in each booking (BookingWithEvent type)', async () => {
      // Arrange
      const bookingWithEventRow = createMockBookingWithEventRow();
      mockQuery.mockResolvedValueOnce({
        rows: [bookingWithEventRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/JOIN.*events/i), // Should JOIN with events table
        ['user-123']
      );

      expect(result).toHaveLength(1);
      const booking = result[0]!;

      // Verify booking fields
      expect(booking.id).toBe(bookingWithEventRow.id);
      expect(booking.userId).toBe(bookingWithEventRow.user_id);
      expect(booking.eventId).toBe(bookingWithEventRow.event_id);
      expect(booking.tickets).toBe(bookingWithEventRow.tickets);
      expect(booking.totalPrice).toBe(199.98);
      expect(booking.status).toBe(bookingWithEventRow.status);
      expect(booking.bookingDate).toEqual(bookingWithEventRow.booking_date);

      // Verify event details
      expect(booking.event).toBeDefined();
      expect(booking.event.id).toBe(bookingWithEventRow.event_id);
      expect(booking.event.eventCode).toBe(bookingWithEventRow.event_code);
      expect(booking.event.name).toBe(bookingWithEventRow.event_name);
      expect(booking.event.venue).toBe(bookingWithEventRow.venue);
      expect(booking.event.category).toBe(bookingWithEventRow.category);
      expect(booking.event.dateTime).toEqual(bookingWithEventRow.date_time);
      expect(booking.event.ticketPrice).toBe(99.99);
      expect(booking.event.seatsAvailable).toBe(bookingWithEventRow.seats_available);
    });

    /**
     * Test: should return bookings sorted by bookingDate descending (most recent first)
     * Validates: Requirement 11.3
     */
    it('should return bookings sorted by bookingDate descending (most recent first)', async () => {
      // Arrange
      const now = new Date();
      
      const booking1Date = new Date(now);
      booking1Date.setDate(booking1Date.getDate() - 10); // 10 days ago
      
      const booking2Date = new Date(now);
      booking2Date.setDate(booking2Date.getDate() - 5); // 5 days ago
      
      const booking3Date = new Date(now);
      booking3Date.setDate(booking3Date.getDate() - 1); // 1 day ago (most recent)

      // Events should be returned sorted by the query (descending by booking_date)
      const sortedBookingRows = [
        createMockBookingWithEventRow({ id: 'booking-3', booking_date: booking3Date }),
        createMockBookingWithEventRow({ id: 'booking-2', booking_date: booking2Date }),
        createMockBookingWithEventRow({ id: 'booking-1', booking_date: booking1Date }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: sortedBookingRows,
        rowCount: 3,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/ORDER BY.*booking_date.*DESC/i),
        ['user-123']
      );

      expect(result).toHaveLength(3);
      expect(result[0]!.id).toBe('booking-3'); // Most recent first
      expect(result[1]!.id).toBe('booking-2');
      expect(result[2]!.id).toBe('booking-1'); // Oldest last

      // Verify sorting (descending)
      expect(result[0]!.bookingDate.getTime()).toBeGreaterThan(result[1]!.bookingDate.getTime());
      expect(result[1]!.bookingDate.getTime()).toBeGreaterThan(result[2]!.bookingDate.getTime());
    });

    /**
     * Test: should only return bookings for the specified user (not other users)
     */
    it('should only return bookings for the specified user (not other users)', async () => {
      // Arrange
      const user1BookingRow = createMockBookingWithEventRow({
        id: 'user1-booking',
        user_id: 'user-1',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [user1BookingRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-1');

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/WHERE.*user_id\s*=/i),
        ['user-1']
      );

      expect(result).toHaveLength(1);
      expect(result[0]!.userId).toBe('user-1');
      // Should NOT contain bookings from other users
      result.forEach((booking: BookingWithEvent) => {
        expect(booking.userId).toBe('user-1');
      });
    });

    /**
     * Test: should handle bookings with different statuses
     */
    it('should handle bookings with different statuses', async () => {
      // Arrange
      const bookingRows = [
        createMockBookingWithEventRow({ id: 'confirmed-booking', status: 'confirmed' }),
        createMockBookingWithEventRow({ id: 'cancelled-booking', status: 'cancelled' }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: bookingRows,
        rowCount: 2,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(result).toHaveLength(2);
      
      const statuses = result.map((b: BookingWithEvent) => b.status);
      expect(statuses).toContain('confirmed');
      expect(statuses).toContain('cancelled');
    });

    /**
     * Test: should convert price fields from strings to numbers
     */
    it('should convert price fields from strings to numbers', async () => {
      // Arrange
      const bookingWithStringPrices = createMockBookingWithEventRow({
        total_price: '250.50',
        ticket_price: '125.25',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [bookingWithStringPrices],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]!.totalPrice).toBe(250.50);
      expect(typeof result[0]!.totalPrice).toBe('number');
      expect(result[0]!.event.ticketPrice).toBe(125.25);
      expect(typeof result[0]!.event.ticketPrice).toBe('number');
    });

    /**
     * Test: should handle events with different categories
     */
    it('should handle events with different categories', async () => {
      // Arrange
      const bookingRows = [
        createMockBookingWithEventRow({ id: 'concert-booking', category: 'concert' }),
        createMockBookingWithEventRow({ id: 'sports-booking', category: 'sports' }),
        createMockBookingWithEventRow({ id: 'theatre-booking', category: 'theatre' }),
        createMockBookingWithEventRow({ id: 'conference-booking', category: 'conference' }),
      ];

      mockQuery.mockResolvedValueOnce({
        rows: bookingRows,
        rowCount: 4,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.findByUserId('user-123');

      // Assert
      expect(result).toHaveLength(4);
      
      const categories = result.map((b: BookingWithEvent) => b.event.category);
      expect(categories).toContain('concert');
      expect(categories).toContain('sports');
      expect(categories).toContain('theatre');
      expect(categories).toContain('conference');
    });
  });

  /**
   * updateStatus() Tests
   * 
   * TDD Red Phase: These tests define the expected behavior of the updateStatus method.
   * The method enables changing a booking's status (e.g., from 'confirmed' to 'cancelled').
   * 
   * Requirements covered:
   * - 12.1: Mark the booking as "cancelled" - the updateStatus method enables this
   * 
   * Task: 5.3 - Write tests for BookingRepository updateStatus
   */
  describe('updateStatus', () => {
    const bookingId = '123e4567-e89b-12d3-a456-426614174000';

    /**
     * Test: Should update booking status from 'confirmed' to 'cancelled'
     * Validates: Requirement 12.1 - Mark the booking as "cancelled"
     */
    it('should update booking status from \'confirmed\' to \'cancelled\'', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'cancelled',
        updated_at: new Date(),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE bookings'),
        expect.arrayContaining([bookingId, 'cancelled'])
      );
      expect(result).not.toBeNull();
      expect(result!.status).toBe('cancelled');
    });

    /**
     * Test: Should update booking status from 'cancelled' to 'confirmed' (edge case)
     * This edge case covers potential re-confirmation scenarios
     */
    it('should update booking status from \'cancelled\' to \'confirmed\' (edge case)', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'confirmed',
        updated_at: new Date(),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'confirmed');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE bookings'),
        expect.arrayContaining([bookingId, 'confirmed'])
      );
      expect(result).not.toBeNull();
      expect(result!.status).toBe('confirmed');
    });

    /**
     * Test: Should return the updated booking
     * Validates that the method returns the full booking object after update
     */
    it('should return the updated booking', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        user_id: 'user-456',
        event_id: 'event-789',
        tickets: 3,
        total_price: '299.97',
        status: 'cancelled',
        booking_date: new Date('2024-01-15T10:30:00Z'),
        created_at: new Date('2024-01-15T10:30:00Z'),
        updated_at: new Date('2024-01-20T14:00:00Z'),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert
      expect(result).not.toBeNull();
      expect(result!.id).toBe(bookingId);
      expect(result!.userId).toBe('user-456');
      expect(result!.eventId).toBe('event-789');
      expect(result!.tickets).toBe(3);
      expect(result!.totalPrice).toBe(299.97);
      expect(result!.status).toBe('cancelled');
      expect(result!.bookingDate).toEqual(updatedBookingRow.booking_date);
      expect(result!.createdAt).toEqual(updatedBookingRow.created_at);
      expect(result!.updatedAt).toEqual(updatedBookingRow.updated_at);
    });

    /**
     * Test: Should update the updatedAt timestamp
     * Validates that the update operation modifies the updated_at field
     */
    it('should update the updatedAt timestamp', async () => {
      // Arrange
      const originalCreatedAt = new Date('2024-01-15T10:30:00Z');
      const newUpdatedAt = new Date('2024-01-20T14:00:00Z');
      
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'cancelled',
        created_at: originalCreatedAt,
        updated_at: newUpdatedAt,
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/updated_at\s*=\s*NOW\(\)|CURRENT_TIMESTAMP/i),
        expect.any(Array)
      );
      expect(result).not.toBeNull();
      expect(result!.updatedAt).toEqual(newUpdatedAt);
      expect(result!.createdAt).toEqual(originalCreatedAt);
      // updatedAt should be different from createdAt after the update
      expect(result!.updatedAt.getTime()).not.toBe(result!.createdAt.getTime());
    });

    /**
     * Test: Should preserve all other booking fields
     * Validates that only status and updatedAt are modified, all other fields remain unchanged
     */
    it('should preserve all other booking fields', async () => {
      // Arrange
      const originalBookingRow = createMockBookingRow({
        id: bookingId,
        user_id: 'user-preserve-test',
        event_id: 'event-preserve-test',
        tickets: 5,
        total_price: '499.95',
        status: 'cancelled', // Status will be changed
        booking_date: new Date('2024-01-10T09:00:00Z'),
        created_at: new Date('2024-01-10T09:00:00Z'),
        updated_at: new Date('2024-01-20T16:30:00Z'),
      });

      mockQuery.mockResolvedValueOnce({
        rows: [originalBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert - all fields except status and updatedAt should be preserved
      expect(result).not.toBeNull();
      expect(result!.id).toBe(bookingId);
      expect(result!.userId).toBe('user-preserve-test');
      expect(result!.eventId).toBe('event-preserve-test');
      expect(result!.tickets).toBe(5);
      expect(result!.totalPrice).toBe(499.95);
      expect(result!.bookingDate).toEqual(originalBookingRow.booking_date);
      expect(result!.createdAt).toEqual(originalBookingRow.created_at);
      // Status should be updated
      expect(result!.status).toBe('cancelled');
    });

    /**
     * Test: Should return null when booking not found
     * Validates proper handling when attempting to update a non-existent booking
     */
    it('should return null when booking not found', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus('nonexistent-booking-id', 'cancelled');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE bookings'),
        expect.arrayContaining(['nonexistent-booking-id', 'cancelled'])
      );
      expect(result).toBeNull();
    });

    /**
     * Test: Should use proper SQL UPDATE query with WHERE clause
     * Validates the correct SQL structure is used
     */
    it('should use proper SQL UPDATE query with WHERE clause', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'cancelled',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert - verify SQL structure
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/UPDATE\s+bookings\s+SET\s+.*status.*WHERE.*id/i),
        expect.any(Array)
      );
    });

    /**
     * Test: Should use RETURNING clause to get updated booking
     * Validates that the query returns the updated row
     */
    it('should use RETURNING clause to get updated booking', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'cancelled',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert - verify RETURNING clause is used
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringMatching(/RETURNING/i),
        expect.any(Array)
      );
    });

    /**
     * Test: Should correctly convert total price from decimal string
     * Validates price field mapping from string to number
     */
    it('should correctly convert total price from decimal string', async () => {
      // Arrange
      const updatedBookingRow = createMockBookingRow({
        id: bookingId,
        status: 'cancelled',
        total_price: '1234.56',
      });

      mockQuery.mockResolvedValueOnce({
        rows: [updatedBookingRow],
        rowCount: 1,
        command: 'UPDATE',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await bookingRepository.updateStatus(bookingId, 'cancelled');

      // Assert
      expect(result).not.toBeNull();
      expect(result!.totalPrice).toBe(1234.56);
      expect(typeof result!.totalPrice).toBe('number');
    });
  });
});
