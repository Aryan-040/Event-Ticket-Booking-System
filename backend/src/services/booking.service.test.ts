/**
 * BookingService Tests - createBooking Method
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the BookingService.createBooking() method.
 * 
 * Requirements covered:
 * - 9.1: Create booking record with status "confirmed" and decrease seats available
 * - 9.2: Reject ticket count less than 1 with ValidationError
 * - 9.3: Reject ticket count exceeding seats available with clear error
 * - 9.4: Reject non-integer ticket count with ValidationError
 * - 9.5: Reject booking for past events with clear error
 * - 9.7: Calculate total price using ticket price × tickets
 * 
 * Task: 5.6 - Write tests for BookingService createBooking with all validation
 */

import { BookingService } from './booking.service';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { ValidationError, NotFoundError, ForbiddenError } from '../middleware/errors';
import { Booking, BookingWithEvent, Event } from '../models';

// Mock the repositories
jest.mock('../repositories/booking.repository');
jest.mock('../repositories/event.repository');

describe('BookingService', () => {
  let bookingService: BookingService;
  let mockBookingRepository: jest.Mocked<BookingRepository>;
  let mockEventRepository: jest.Mocked<EventRepository>;

  // Sample test data
  const mockUserId = '123e4567-e89b-12d3-a456-426614174001';
  const mockEventId = '123e4567-e89b-12d3-a456-426614174002';

  // Future date for valid events
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
  // Past date for testing rejection
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago

  const mockEvent: Event = {
    id: mockEventId,
    eventCode: 'CONF2024',
    name: 'Tech Conference 2024',
    venue: 'Convention Center',
    category: 'conference',
    dateTime: futureDate,
    ticketPrice: 100.00,
    seatsAvailable: 50,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockBooking: Booking = {
    id: '123e4567-e89b-12d3-a456-426614174003',
    userId: mockUserId,
    eventId: mockEventId,
    tickets: 2,
    totalPrice: 200.00,
    status: 'confirmed',
    bookingDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Create fresh mock instances for each test
    mockBookingRepository = new BookingRepository() as jest.Mocked<BookingRepository>;
    mockEventRepository = new EventRepository() as jest.Mocked<EventRepository>;

    // Setup default mock implementations
    mockBookingRepository.create = jest.fn();
    mockBookingRepository.findById = jest.fn();
    mockBookingRepository.findByUserId = jest.fn();
    mockBookingRepository.updateStatus = jest.fn();

    mockEventRepository.findById = jest.fn();
    mockEventRepository.updateSeats = jest.fn();

    // Create BookingService with mocked repositories
    bookingService = new BookingService(mockBookingRepository, mockEventRepository);
  });

  describe('createBooking', () => {
    // =========================================================================
    // Successful booking tests
    // =========================================================================
    describe('successful booking', () => {
      /**
       * Requirement 9.1: Create booking when ticket count is valid
       */
      it('should create booking when ticket count is valid', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 48, // 50 - 2 tickets
        });
        mockBookingRepository.create.mockResolvedValueOnce(mockBooking);

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 2);

        // Assert
        expect(result).toBeDefined();
        expect(result.id).toBe(mockBooking.id);
        expect(result.userId).toBe(mockUserId);
        expect(result.eventId).toBe(mockEventId);
        expect(result.tickets).toBe(2);
      });

      /**
       * Requirement 9.1: Decrease event seats available by ticket count
       */
      it('should decrease event seats available by ticket count', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 45, // 50 - 5 tickets
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: 5,
          totalPrice: 500.00,
        });

        // Act
        await bookingService.createBooking(mockUserId, mockEventId, 5);

        // Assert - updateSeats should be called with negative delta to decrease seats
        expect(mockEventRepository.updateSeats).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, -5);
      });

      /**
       * Requirement 9.7: Calculate total price (ticketPrice × tickets)
       */
      it('should calculate total price (ticketPrice × tickets)', async () => {
        // Arrange
        const ticketCount = 3;
        const expectedTotalPrice = mockEvent.ticketPrice * ticketCount; // 100 × 3 = 300

        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 47,
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: ticketCount,
          totalPrice: expectedTotalPrice,
        });

        // Act
        await bookingService.createBooking(mockUserId, mockEventId, ticketCount);

        // Assert - create should be called with calculated totalPrice
        expect(mockBookingRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: mockUserId,
            eventId: mockEventId,
            tickets: ticketCount,
            totalPrice: expectedTotalPrice,
          })
        );
      });

      /**
       * Requirement 9.1: Set booking status to 'confirmed'
       */
      it('should set booking status to confirmed', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 48,
        });
        mockBookingRepository.create.mockResolvedValueOnce(mockBooking);

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 2);

        // Assert
        expect(result.status).toBe('confirmed');
        expect(mockBookingRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            status: 'confirmed',
          })
        );
      });

      /**
       * Requirement 9.6: Record bookingDate as current timestamp
       */
      it('should record bookingDate as current timestamp', async () => {
        // Arrange
        const bookingDateBefore = new Date();
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 48,
        });
        mockBookingRepository.create.mockResolvedValueOnce(mockBooking);

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 2);
        const bookingDateAfter = new Date();

        // Assert - bookingDate should be recorded (repository handles the actual timestamp)
        expect(result.bookingDate).toBeDefined();
        expect(result.bookingDate).toBeInstanceOf(Date);
        // The booking date should be within a reasonable time window
        expect(result.bookingDate.getTime()).toBeGreaterThanOrEqual(bookingDateBefore.getTime() - 1000);
        expect(result.bookingDate.getTime()).toBeLessThanOrEqual(bookingDateAfter.getTime() + 1000);
      });

      /**
       * Test for booking exactly 1 ticket (minimum valid)
       */
      it('should create booking with exactly 1 ticket', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 49,
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: 1,
          totalPrice: 100.00,
        });

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 1);

        // Assert
        expect(result.tickets).toBe(1);
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, -1);
      });

      /**
       * Test for booking all available tickets
       */
      it('should create booking when tickets equals seats available', async () => {
        // Arrange
        const eventWithFewSeats: Event = {
          ...mockEvent,
          seatsAvailable: 5,
        };
        mockEventRepository.findById.mockResolvedValueOnce(eventWithFewSeats);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...eventWithFewSeats,
          seatsAvailable: 0,
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: 5,
          totalPrice: 500.00,
        });

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 5);

        // Assert
        expect(result).toBeDefined();
        expect(result.tickets).toBe(5);
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, -5);
      });
    });

    // =========================================================================
    // Validation error tests - ticket count less than 1 (Requirement 9.2)
    // =========================================================================
    describe('validation errors - ticket count less than 1', () => {
      /**
       * Requirement 9.2: Reject ticket count less than 1 (ValidationError)
       */
      it('should reject ticket count less than 1 (ValidationError)', async () => {
        // Act & Assert - no need to arrange mocks since validation happens first
        await expect(bookingService.createBooking(mockUserId, mockEventId, 0))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Requirement 9.2: Reject ticket count of 0 (ValidationError)
       */
      it('should reject ticket count of 0 (ValidationError)', async () => {
        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 0))
          .rejects
          .toThrow(ValidationError);
        
        await expect(bookingService.createBooking(mockUserId, mockEventId, 0))
          .rejects
          .toThrow(/ticket.*at least 1|ticket.*positive|ticket.*must be/i);

        // Verify repository methods were NOT called
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });

      /**
       * Requirement 9.2: Reject negative ticket count (ValidationError)
       */
      it('should reject negative ticket count (ValidationError)', async () => {
        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, -1))
          .rejects
          .toThrow(ValidationError);
        
        await expect(bookingService.createBooking(mockUserId, mockEventId, -5))
          .rejects
          .toThrow(ValidationError);

        // Verify repository methods were NOT called
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation error tests - non-integer ticket count (Requirement 9.4)
    // =========================================================================
    describe('validation errors - non-integer ticket count', () => {
      /**
       * Requirement 9.4: Reject non-integer ticket count (ValidationError)
       */
      it('should reject non-integer ticket count (ValidationError)', async () => {
        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 2.5))
          .rejects
          .toThrow(ValidationError);
        
        await expect(bookingService.createBooking(mockUserId, mockEventId, 2.5))
          .rejects
          .toThrow(/integer|whole number/i);

        // Verify repository methods were NOT called
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });

      /**
       * Test for decimal ticket count
       */
      it('should reject decimal ticket count', async () => {
        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 1.5))
          .rejects
          .toThrow(ValidationError);

        await expect(bookingService.createBooking(mockUserId, mockEventId, 0.99))
          .rejects
          .toThrow(ValidationError);

        // Verify no DB operations
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Insufficient seats tests (Requirement 9.3)
    // =========================================================================
    describe('insufficient seats', () => {
      /**
       * Requirement 9.3: Reject when tickets exceed seats available
       */
      it('should reject when tickets exceed seats available', async () => {
        // Arrange - event has only 5 seats available
        const eventWithLimitedSeats: Event = {
          ...mockEvent,
          seatsAvailable: 5,
        };
        mockEventRepository.findById.mockResolvedValueOnce(eventWithLimitedSeats);

        // Act & Assert - try to book 10 tickets
        await expect(bookingService.createBooking(mockUserId, mockEventId, 10))
          .rejects
          .toThrow(/insufficient.*seats|not enough.*seats|exceed.*available/i);

        // Verify booking was NOT created
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });

      /**
       * Requirement 9.3: Should NOT modify seats available when rejected
       */
      it('should NOT modify seats available when rejected due to insufficient seats', async () => {
        // Arrange
        const eventWithLimitedSeats: Event = {
          ...mockEvent,
          seatsAvailable: 3,
        };
        mockEventRepository.findById.mockResolvedValueOnce(eventWithLimitedSeats);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 5))
          .rejects
          .toThrow();

        // Verify seats were NOT modified
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });

      /**
       * Requirement 9.3: Should provide clear error message about insufficient seats
       */
      it('should provide clear error message about insufficient seats', async () => {
        // Arrange
        const eventWithLimitedSeats: Event = {
          ...mockEvent,
          seatsAvailable: 2,
        };
        mockEventRepository.findById.mockResolvedValueOnce(eventWithLimitedSeats);

        // Act & Assert - error message should be informative
        await expect(bookingService.createBooking(mockUserId, mockEventId, 10))
          .rejects
          .toThrow(/insufficient|not enough|exceed|available/i);
      });

      /**
       * Test: Reject booking for sold out event (0 seats)
       */
      it('should reject booking when event is sold out (0 seats)', async () => {
        // Arrange
        const soldOutEvent: Event = {
          ...mockEvent,
          seatsAvailable: 0,
        };
        mockEventRepository.findById.mockResolvedValueOnce(soldOutEvent);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 1))
          .rejects
          .toThrow(/insufficient|sold out|no.*available|not enough/i);

        // Verify no modifications
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Past event tests (Requirement 9.5)
    // =========================================================================
    describe('past event rejection', () => {
      /**
       * Requirement 9.5: Reject booking for event whose date has passed
       */
      it('should reject booking for event whose date has passed', async () => {
        // Arrange - event with past date
        const pastEvent: Event = {
          ...mockEvent,
          dateTime: pastDate,
        };
        mockEventRepository.findById.mockResolvedValueOnce(pastEvent);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 2))
          .rejects
          .toThrow(/past|already.*occurred|event.*ended|has.*passed/i);

        // Verify no modifications
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });

      /**
       * Requirement 9.5: Provide clear error message about past event
       */
      it('should provide clear error message about past event', async () => {
        // Arrange
        const pastEvent: Event = {
          ...mockEvent,
          dateTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        };
        mockEventRepository.findById.mockResolvedValueOnce(pastEvent);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 1))
          .rejects
          .toThrow(/past|already.*occurred|event.*ended|has.*passed/i);
      });

      /**
       * Test: Reject booking for event happening right now (edge case)
       */
      it('should reject booking for event happening at current moment', async () => {
        // Arrange - event happening right now
        const currentEvent: Event = {
          ...mockEvent,
          dateTime: new Date(Date.now() - 1000), // 1 second ago
        };
        mockEventRepository.findById.mockResolvedValueOnce(currentEvent);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 1))
          .rejects
          .toThrow(/past|already.*occurred|event.*ended|has.*passed/i);
      });
    });

    // =========================================================================
    // Event not found tests
    // =========================================================================
    describe('event not found', () => {
      /**
       * Reject booking for non-existent event (NotFoundError)
       */
      it('should reject booking for non-existent event (NotFoundError)', async () => {
        // Arrange - event not found
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 2))
          .rejects
          .toThrow(NotFoundError);

        // Verify no modifications
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.create).not.toHaveBeenCalled();
      });

      /**
       * Test: Error message should indicate event not found
       */
      it('should provide clear error message when event not found', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, 'non-existent-id', 1))
          .rejects
          .toThrow(/event.*not found/i);
      });
    });

    // =========================================================================
    // Order of operations tests
    // =========================================================================
    describe('order of operations', () => {
      /**
       * Validation should happen before database lookups
       */
      it('should validate ticket count before fetching event', async () => {
        // Act & Assert - invalid ticket count should fail without DB lookup
        await expect(bookingService.createBooking(mockUserId, mockEventId, 0))
          .rejects
          .toThrow(ValidationError);

        // Verify no DB operations occurred
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
      });

      /**
       * Event existence should be checked before availability check
       */
      it('should check event existence before checking availability', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.createBooking(mockUserId, mockEventId, 2))
          .rejects
          .toThrow(NotFoundError);

        // Verify findById was called
        expect(mockEventRepository.findById).toHaveBeenCalledWith(mockEventId);
      });

      /**
       * Seats should be decremented before booking is created
       */
      it('should decrement seats before creating booking', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 48,
        });
        mockBookingRepository.create.mockResolvedValueOnce(mockBooking);

        // Act
        await bookingService.createBooking(mockUserId, mockEventId, 2);

        // Assert - check call order using invocationCallOrder
        const updateSeatsCallOrder = mockEventRepository.updateSeats.mock.invocationCallOrder;
        const createCallOrder = mockBookingRepository.create.mock.invocationCallOrder;
        
        // Both should have been called
        expect(updateSeatsCallOrder.length).toBeGreaterThan(0);
        expect(createCallOrder.length).toBeGreaterThan(0);
        
        // updateSeats should be called before create
        expect(updateSeatsCallOrder[0]).toBeLessThan(createCallOrder[0] as number);
      });
    });

    // =========================================================================
    // Edge cases
    // =========================================================================
    describe('edge cases', () => {
      /**
       * Handle large ticket quantities
       */
      it('should handle large ticket quantities correctly', async () => {
        // Arrange
        const largeCapacityEvent: Event = {
          ...mockEvent,
          seatsAvailable: 10000,
          ticketPrice: 25.00,
        };
        mockEventRepository.findById.mockResolvedValueOnce(largeCapacityEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...largeCapacityEvent,
          seatsAvailable: 9900,
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: 100,
          totalPrice: 2500.00, // 100 × 25
        });

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 100);

        // Assert
        expect(result.tickets).toBe(100);
        expect(mockBookingRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            tickets: 100,
            totalPrice: 2500.00,
          })
        );
      });

      /**
       * Handle decimal ticket prices correctly
       */
      it('should calculate total price correctly with decimal prices', async () => {
        // Arrange
        const eventWithDecimalPrice: Event = {
          ...mockEvent,
          ticketPrice: 49.99,
        };
        mockEventRepository.findById.mockResolvedValueOnce(eventWithDecimalPrice);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...eventWithDecimalPrice,
          seatsAvailable: 47,
        });
        mockBookingRepository.create.mockResolvedValueOnce({
          ...mockBooking,
          tickets: 3,
          totalPrice: 149.97, // 49.99 × 3
        });

        // Act
        await bookingService.createBooking(mockUserId, mockEventId, 3);

        // Assert - should pass the calculated total price
        expect(mockBookingRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            totalPrice: expect.closeTo(149.97, 2),
          })
        );
      });

      /**
       * Test future event at the boundary (just about to start)
       */
      it('should allow booking for event just about to start', async () => {
        // Arrange - event 1 minute in the future
        const soonEvent: Event = {
          ...mockEvent,
          dateTime: new Date(Date.now() + 60 * 1000), // 1 minute from now
        };
        mockEventRepository.findById.mockResolvedValueOnce(soonEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...soonEvent,
          seatsAvailable: 48,
        });
        mockBookingRepository.create.mockResolvedValueOnce(mockBooking);

        // Act
        const result = await bookingService.createBooking(mockUserId, mockEventId, 2);

        // Assert - should succeed
        expect(result).toBeDefined();
        expect(mockBookingRepository.create).toHaveBeenCalled();
      });
    });
  });

  // ===========================================================================
  // getUserBookings Tests
  // 
  // TDD Red Phase: Tests written FIRST before the implementation.
  // 
  // Requirements covered:
  // - 11.1: Return all bookings made by that user
  // - 11.2: Include event details (name, venue, date/time), tickets, total price, booking date, status
  // - 11.3: Return bookings sorted by booking date/time descending (most recent first)
  // 
  // Task: 5.8 - Write tests for BookingService getUserBookings
  // ===========================================================================
  describe('getUserBookings', () => {
    // Sample test data
    const mockUserId = '123e4567-e89b-12d3-a456-426614174001';
    const otherUserId = '123e4567-e89b-12d3-a456-426614174099';

    // Future date for valid events
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const mockEvent1: Event = {
      id: '123e4567-e89b-12d3-a456-426614174010',
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 100.00,
      seatsAvailable: 50,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockEvent2: Event = {
      id: '123e4567-e89b-12d3-a456-426614174011',
      eventCode: 'ROCK2024',
      name: 'Rock Festival',
      venue: 'Stadium Arena',
      category: 'concert',
      dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      ticketPrice: 75.00,
      seatsAvailable: 200,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Bookings sorted by booking date descending (most recent first)
    const recentBookingDate = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000); // 1 day ago
    const olderBookingDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000); // 5 days ago

    const mockBookingWithEvent1: BookingWithEvent = {
      id: '123e4567-e89b-12d3-a456-426614174020',
      userId: mockUserId,
      eventId: mockEvent1.id,
      tickets: 2,
      totalPrice: 200.00,
      status: 'confirmed',
      bookingDate: recentBookingDate,
      createdAt: recentBookingDate,
      updatedAt: recentBookingDate,
      event: mockEvent1,
    };

    const mockBookingWithEvent2: BookingWithEvent = {
      id: '123e4567-e89b-12d3-a456-426614174021',
      userId: mockUserId,
      eventId: mockEvent2.id,
      tickets: 4,
      totalPrice: 300.00,
      status: 'confirmed',
      bookingDate: olderBookingDate,
      createdAt: olderBookingDate,
      updatedAt: olderBookingDate,
      event: mockEvent2,
    };

    // =========================================================================
    // Basic functionality tests
    // =========================================================================
    describe('basic functionality', () => {
      /**
       * Requirement 11.1: Return all bookings made by that user
       */
      it('should return all bookings for a user', async () => {
        // Arrange
        const userBookings = [mockBookingWithEvent1, mockBookingWithEvent2];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(userBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(2);
        expect(mockBookingRepository.findByUserId).toHaveBeenCalledWith(mockUserId);
        expect(mockBookingRepository.findByUserId).toHaveBeenCalledTimes(1);
      });

      /**
       * Requirement 11.1: Call bookingRepository.findByUserId
       */
      it('should call bookingRepository.findByUserId with correct userId', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(mockBookingRepository.findByUserId).toHaveBeenCalledWith(mockUserId);
      });

      /**
       * Should return the array of bookings from the repository
       */
      it('should return the array of bookings from repository', async () => {
        // Arrange
        const expectedBookings = [mockBookingWithEvent1, mockBookingWithEvent2];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(expectedBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toEqual(expectedBookings);
      });
    });

    // =========================================================================
    // BookingWithEvent type tests - Requirement 11.2
    // =========================================================================
    describe('booking with event details', () => {
      /**
       * Requirement 11.2: Include event details (name, venue, date/time), tickets, total price, booking date, status
       * Verify BookingWithEvent type is returned
       */
      it('should return bookings with event details (BookingWithEvent type)', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert - verify structure matches BookingWithEvent
        expect(result).toHaveLength(1);
        const booking = result[0]!;
        
        // Booking properties
        expect(booking).toHaveProperty('id');
        expect(booking).toHaveProperty('userId');
        expect(booking).toHaveProperty('eventId');
        expect(booking).toHaveProperty('tickets');
        expect(booking).toHaveProperty('totalPrice');
        expect(booking).toHaveProperty('status');
        expect(booking).toHaveProperty('bookingDate');
        
        // Event property (Requirement 11.2)
        expect(booking).toHaveProperty('event');
      });

      /**
       * Requirement 11.2: Include event name
       */
      it('should include event name in booking details', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.event.name).toBe('Tech Conference 2024');
      });

      /**
       * Requirement 11.2: Include event venue
       */
      it('should include event venue in booking details', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.event.venue).toBe('Convention Center');
      });

      /**
       * Requirement 11.2: Include event dateTime
       */
      it('should include event dateTime in booking details', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.event.dateTime).toBeInstanceOf(Date);
        expect(result[0]!.event.dateTime).toEqual(futureDate);
      });

      /**
       * Requirement 11.2: Include ticketPrice in event details
       */
      it('should include ticketPrice in event details', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.event.ticketPrice).toBe(100.00);
      });

      /**
       * Requirement 11.2: Include tickets in booking
       */
      it('should include number of tickets in booking', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.tickets).toBe(2);
      });

      /**
       * Requirement 11.2: Include totalPrice in booking
       */
      it('should include total price in booking', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.totalPrice).toBe(200.00);
      });

      /**
       * Requirement 11.2: Include bookingDate in booking
       */
      it('should include booking date in booking', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.bookingDate).toBeInstanceOf(Date);
        expect(result[0]!.bookingDate).toEqual(recentBookingDate);
      });

      /**
       * Requirement 11.2: Include status in booking
       */
      it('should include status in booking', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!.status).toBe('confirmed');
      });
    });

    // =========================================================================
    // Empty results - no bookings
    // =========================================================================
    describe('empty results', () => {
      /**
       * Should return empty array when user has no bookings
       * Return [] not null when no bookings found
       */
      it('should return empty array when user has no bookings', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toEqual([]);
        expect(result).toBeInstanceOf(Array);
        expect(result).toHaveLength(0);
      });

      /**
       * Return [] not null
       */
      it('should return empty array not null when no bookings exist', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).not.toBeNull();
        expect(Array.isArray(result)).toBe(true);
      });

      /**
       * Should still call repository with correct userId even for empty result
       */
      it('should call repository with correct userId for user with no bookings', async () => {
        // Arrange
        const newUserId = '123e4567-e89b-12d3-a456-426614174999';
        mockBookingRepository.findByUserId.mockResolvedValueOnce([]);

        // Act
        await bookingService.getUserBookings(newUserId);

        // Assert
        expect(mockBookingRepository.findByUserId).toHaveBeenCalledWith(newUserId);
      });
    });

    // =========================================================================
    // Sorting tests - Requirement 11.3
    // =========================================================================
    describe('sorting by booking date', () => {
      /**
       * Requirement 11.3: Return bookings sorted by booking date/time descending (most recent first)
       */
      it('should return bookings sorted by booking date descending (most recent first)', async () => {
        // Arrange - repository returns in correct order (most recent first)
        const sortedBookings = [mockBookingWithEvent1, mockBookingWithEvent2];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(sortedBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert - most recent booking first
        expect(result).toHaveLength(2);
        expect(result[0]!.bookingDate.getTime()).toBeGreaterThan(result[1]!.bookingDate.getTime());
      });

      /**
       * Requirement 11.3: Verify order in returned array
       */
      it('should maintain booking order from repository (descending by booking date)', async () => {
        // Arrange - create multiple bookings with distinct dates
        const booking1 = {
          ...mockBookingWithEvent1,
          id: 'booking-1',
          bookingDate: new Date('2024-01-15T10:00:00Z'), // oldest
        };
        const booking2 = {
          ...mockBookingWithEvent1,
          id: 'booking-2',
          bookingDate: new Date('2024-01-18T10:00:00Z'), // middle
        };
        const booking3 = {
          ...mockBookingWithEvent1,
          id: 'booking-3',
          bookingDate: new Date('2024-01-20T10:00:00Z'), // most recent
        };

        // Repository returns in descending order
        const sortedBookings = [booking3, booking2, booking1];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(sortedBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert - order should be preserved (most recent first)
        expect(result).toHaveLength(3);
        expect(result[0]!.id).toBe('booking-3');
        expect(result[1]!.id).toBe('booking-2');
        expect(result[2]!.id).toBe('booking-1');
      });

      /**
       * Most recent booking first
       */
      it('should have most recent booking as the first element', async () => {
        // Arrange
        const sortedBookings = [mockBookingWithEvent1, mockBookingWithEvent2];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(sortedBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(2);
        expect(result[0]).toEqual(mockBookingWithEvent1);
        expect(result[0]!.bookingDate).toEqual(recentBookingDate);
      });
    });

    // =========================================================================
    // User isolation tests
    // =========================================================================
    describe('user isolation', () => {
      /**
       * Should only return bookings for the specified user
       * Don't return other users' bookings
       */
      it('should only return bookings for the specified user', async () => {
        // Arrange - only return bookings for the requested user
        const user1Bookings = [mockBookingWithEvent1, mockBookingWithEvent2];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(user1Bookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert - all bookings belong to the requested user
        result.forEach(booking => {
          expect(booking.userId).toBe(mockUserId);
        });
      });

      /**
       * Should not include other users' bookings
       */
      it('should not include other users bookings', async () => {
        // Arrange
        const userSpecificBookings = [mockBookingWithEvent1];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(userSpecificBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert - no bookings from other users
        const hasOtherUserBookings = result.some(booking => booking.userId !== mockUserId);
        expect(hasOtherUserBookings).toBe(false);
      });

      /**
       * Different users should get different bookings
       */
      it('should return different bookings for different users', async () => {
        // Arrange - setup user1 bookings
        const user1Bookings = [mockBookingWithEvent1];
        mockBookingRepository.findByUserId.mockResolvedValueOnce(user1Bookings);

        // Act - get user1 bookings
        const user1Result = await bookingService.getUserBookings(mockUserId);

        // Arrange - setup user2 bookings (different user, different bookings)
        const user2Booking: BookingWithEvent = {
          ...mockBookingWithEvent2,
          id: 'other-user-booking',
          userId: otherUserId,
        };
        mockBookingRepository.findByUserId.mockResolvedValueOnce([user2Booking]);

        // Act - get user2 bookings
        const user2Result = await bookingService.getUserBookings(otherUserId);

        // Assert - results are different
        expect(user1Result).not.toEqual(user2Result);
        expect(user1Result).toHaveLength(1);
        expect(user2Result).toHaveLength(1);
        expect(user1Result[0]!.userId).toBe(mockUserId);
        expect(user2Result[0]!.userId).toBe(otherUserId);
      });

      /**
       * Repository should be called with the correct userId each time
       */
      it('should call repository with correct userId for each request', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValue([]);

        // Act
        await bookingService.getUserBookings(mockUserId);
        await bookingService.getUserBookings(otherUserId);

        // Assert
        expect(mockBookingRepository.findByUserId).toHaveBeenNthCalledWith(1, mockUserId);
        expect(mockBookingRepository.findByUserId).toHaveBeenNthCalledWith(2, otherUserId);
      });
    });

    // =========================================================================
    // Edge cases
    // =========================================================================
    describe('edge cases', () => {
      /**
       * Handle user with many bookings
       */
      it('should handle user with many bookings', async () => {
        // Arrange - create many bookings
        const manyBookings: BookingWithEvent[] = Array.from({ length: 50 }, (_, index) => ({
          ...mockBookingWithEvent1,
          id: `booking-${index}`,
          bookingDate: new Date(Date.now() - index * 24 * 60 * 60 * 1000), // Each day earlier
        }));
        mockBookingRepository.findByUserId.mockResolvedValueOnce(manyBookings);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(50);
      });

      /**
       * Handle bookings with both confirmed and cancelled status
       */
      it('should include both confirmed and cancelled bookings', async () => {
        // Arrange
        const confirmedBooking = { ...mockBookingWithEvent1, status: 'confirmed' as const };
        const cancelledBooking = { 
          ...mockBookingWithEvent2, 
          status: 'cancelled' as const,
          bookingDate: olderBookingDate,
        };
        mockBookingRepository.findByUserId.mockResolvedValueOnce([confirmedBooking, cancelledBooking]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(2);
        expect(result.some(b => b.status === 'confirmed')).toBe(true);
        expect(result.some(b => b.status === 'cancelled')).toBe(true);
      });

      /**
       * Handle single booking
       */
      it('should handle user with single booking', async () => {
        // Arrange
        mockBookingRepository.findByUserId.mockResolvedValueOnce([mockBookingWithEvent1]);

        // Act
        const result = await bookingService.getUserBookings(mockUserId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0]!).toEqual(mockBookingWithEvent1);
      });
    });
  });

  // ===========================================================================
  // cancelBooking Tests
  // 
  // TDD Red Phase: Tests written FIRST before the implementation.
  // 
  // Requirements covered:
  // - 12.1: Mark booking as cancelled and return tickets to seats
  // - 12.2: Only owner can cancel (ForbiddenError for wrong user)
  // - 12.3: Cannot cancel after event started (ValidationError for past event)
  // - 12.4: Cannot cancel already cancelled booking (ValidationError)
  // - 12.5: Not found error for non-existent booking (NotFoundError)
  // 
  // Task: 5.11 - Write tests for BookingService cancelBooking with all validation
  // ===========================================================================
  describe('cancelBooking', () => {
    // Sample test data
    const mockUserId = '123e4567-e89b-12d3-a456-426614174001';
    const otherUserId = '123e4567-e89b-12d3-a456-426614174099';
    const mockBookingId = '123e4567-e89b-12d3-a456-426614174003';
    const mockEventId = '123e4567-e89b-12d3-a456-426614174002';

    // Future date for valid events
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    // Past date for testing rejection
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago

    const mockEvent: Event = {
      id: mockEventId,
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: futureDate,
      ticketPrice: 100.00,
      seatsAvailable: 48,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockConfirmedBooking: Booking = {
      id: mockBookingId,
      userId: mockUserId,
      eventId: mockEventId,
      tickets: 2,
      totalPrice: 200.00,
      status: 'confirmed',
      bookingDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const mockCancelledBooking: Booking = {
      ...mockConfirmedBooking,
      status: 'cancelled',
    };

    // =========================================================================
    // Successful cancellation tests (Requirement 12.1)
    // =========================================================================
    describe('successful cancellation', () => {
      /**
       * Requirement 12.1: Mark booking as 'cancelled'
       */
      it('should mark booking as cancelled', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 50, // 48 + 2 tickets returned
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        const result = await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert
        expect(result.status).toBe('cancelled');
        expect(mockBookingRepository.updateStatus).toHaveBeenCalledWith(mockBookingId, 'cancelled');
      });

      /**
       * Requirement 12.1: Return tickets to event's seats available
       */
      it('should return tickets to event seats available', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 50,
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert - updateSeats should be called with positive delta to increase seats
        expect(mockEventRepository.updateSeats).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, 2); // Return 2 tickets
      });

      /**
       * Requirement 12.1: Return the cancelled booking
       */
      it('should return the cancelled booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 50,
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        const result = await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert
        expect(result).toBeDefined();
        expect(result.id).toBe(mockBookingId);
        expect(result.userId).toBe(mockUserId);
        expect(result.eventId).toBe(mockEventId);
        expect(result.status).toBe('cancelled');
      });

      /**
       * Should correctly return larger ticket quantities
       */
      it('should correctly return larger ticket quantities to seats', async () => {
        // Arrange
        const bookingWithManyTickets: Booking = {
          ...mockConfirmedBooking,
          tickets: 10,
          totalPrice: 1000.00,
        };
        mockBookingRepository.findById.mockResolvedValueOnce(bookingWithManyTickets);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 58, // 48 + 10
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce({
          ...bookingWithManyTickets,
          status: 'cancelled',
        });

        // Act
        await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, 10);
      });

      /**
       * Should update status before returning (verify order)
       */
      it('should update seats before updating booking status', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 50,
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert - check call order
        const updateSeatsCallOrder = mockEventRepository.updateSeats.mock.invocationCallOrder;
        const updateStatusCallOrder = mockBookingRepository.updateStatus.mock.invocationCallOrder;

        expect(updateSeatsCallOrder.length).toBeGreaterThan(0);
        expect(updateStatusCallOrder.length).toBeGreaterThan(0);
        expect(updateSeatsCallOrder[0]).toBeLessThan(updateStatusCallOrder[0] as number);
      });
    });

    // =========================================================================
    // Ownership validation tests (Requirement 12.2)
    // =========================================================================
    describe('ownership validation', () => {
      /**
       * Requirement 12.2: Reject if user is not the booking owner
       */
      it('should reject if user is not the booking owner', async () => {
        // Arrange - booking belongs to mockUserId, but otherUserId tries to cancel
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, otherUserId))
          .rejects
          .toThrow(/forbidden|not.*owner|access.*denied|unauthorized/i);

        // Verify no modifications were made
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
      });

      /**
       * Requirement 12.2: Throw ForbiddenError for wrong user
       */
      it('should throw ForbiddenError for wrong user', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, otherUserId))
          .rejects
          .toThrow(ForbiddenError);
      });

      /**
       * Should not modify booking status when ownership check fails
       */
      it('should not modify booking status when ownership check fails', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, otherUserId))
          .rejects
          .toThrow(ForbiddenError);

        // Verify updateStatus was NOT called
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
      });

      /**
       * Should allow owner to cancel their own booking
       */
      it('should allow owner to cancel their own booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 50,
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        const result = await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert - should succeed
        expect(result).toBeDefined();
        expect(result.status).toBe('cancelled');
      });
    });

    // =========================================================================
    // Event started validation tests (Requirement 12.3)
    // =========================================================================
    describe('event started validation', () => {
      /**
       * Requirement 12.3: Reject if event has already started
       */
      it('should reject if event has already started', async () => {
        // Arrange - event in the past
        const pastEvent: Event = {
          ...mockEvent,
          dateTime: pastDate,
        };
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(pastEvent);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(/started|past|already.*occurred|event.*ended|has.*passed/i);

        // Verify no modifications were made
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
      });

      /**
       * Requirement 12.3: Throw ValidationError for past event
       */
      it('should throw ValidationError for past event', async () => {
        // Arrange
        const pastEvent: Event = {
          ...mockEvent,
          dateTime: pastDate,
        };
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(pastEvent);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should reject for event happening right now (edge case)
       */
      it('should reject for event happening at current moment', async () => {
        // Arrange - event 1 second ago
        const currentEvent: Event = {
          ...mockEvent,
          dateTime: new Date(Date.now() - 1000),
        };
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(currentEvent);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should allow cancellation for event in the future
       */
      it('should allow cancellation for event in the future', async () => {
        // Arrange - event 1 minute from now
        const soonEvent: Event = {
          ...mockEvent,
          dateTime: new Date(Date.now() + 60 * 1000),
        };
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(soonEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...soonEvent,
          seatsAvailable: 50,
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce(mockCancelledBooking);

        // Act
        const result = await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert - should succeed
        expect(result).toBeDefined();
        expect(result.status).toBe('cancelled');
      });
    });

    // =========================================================================
    // Already cancelled validation tests (Requirement 12.4)
    // =========================================================================
    describe('already cancelled validation', () => {
      const alreadyCancelledBooking: Booking = {
        ...mockConfirmedBooking,
        status: 'cancelled',
      };

      /**
       * Requirement 12.4: Reject if booking is already cancelled
       */
      it('should reject if booking is already cancelled', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(/already.*cancelled|already.*canceled/i);
      });

      /**
       * Requirement 12.4: Throw ValidationError for already cancelled booking
       */
      it('should throw ValidationError for already cancelled booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Requirement 12.4: Should NOT return tickets to seats again
       */
      it('should NOT return tickets to seats for already cancelled booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);

        // Verify seats were NOT modified
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });

      /**
       * Should NOT update booking status when already cancelled
       */
      it('should NOT update booking status when already cancelled', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);

        // Verify updateStatus was NOT called
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
      });

      /**
       * Idempotent: Multiple cancellation attempts should all fail
       */
      it('should reject multiple cancellation attempts', async () => {
        // Arrange - first cancellation attempt
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert - first attempt
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);

        // Arrange - second cancellation attempt
        mockBookingRepository.findById.mockResolvedValueOnce(alreadyCancelledBooking);

        // Act & Assert - second attempt
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ValidationError);

        // Verify no modifications in either attempt
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Not found validation tests (Requirement 12.5)
    // =========================================================================
    describe('not found validation', () => {
      /**
       * Requirement 12.5: Reject for non-existent booking
       */
      it('should reject for non-existent booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.cancelBooking('non-existent-id', mockUserId))
          .rejects
          .toThrow(/not found/i);
      });

      /**
       * Requirement 12.5: Throw NotFoundError
       */
      it('should throw NotFoundError for non-existent booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.cancelBooking('non-existent-id', mockUserId))
          .rejects
          .toThrow(NotFoundError);
      });

      /**
       * Should provide clear error message indicating booking not found
       */
      it('should provide clear error message when booking not found', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.cancelBooking('non-existent-id', mockUserId))
          .rejects
          .toThrow(/booking.*not found/i);
      });

      /**
       * Should not attempt to modify anything for non-existent booking
       */
      it('should not attempt to modify anything for non-existent booking', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(bookingService.cancelBooking('non-existent-id', mockUserId))
          .rejects
          .toThrow(NotFoundError);

        // Verify no modifications
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
        expect(mockBookingRepository.updateStatus).not.toHaveBeenCalled();
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation order tests
    // =========================================================================
    describe('validation order', () => {
      /**
       * Check booking exists first, then ownership
       */
      it('should check booking exists before ownership', async () => {
        // Arrange
        mockBookingRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert - should throw NotFoundError not ForbiddenError
        await expect(bookingService.cancelBooking('non-existent-id', otherUserId))
          .rejects
          .toThrow(NotFoundError);
      });

      /**
       * Check ownership before event started check
       */
      it('should check ownership before event started', async () => {
        // Arrange - booking exists, but different owner
        const bookingForOtherUser: Booking = {
          ...mockConfirmedBooking,
          userId: 'another-user-id',
        };
        mockBookingRepository.findById.mockResolvedValueOnce(bookingForOtherUser);

        // Act & Assert - should throw ForbiddenError not ValidationError
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(ForbiddenError);

        // Should not check event since ownership failed
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
      });

      /**
       * Check already cancelled before event started
       */
      it('should check already cancelled before event started', async () => {
        // Arrange - booking is already cancelled
        const cancelledBooking: Booking = {
          ...mockConfirmedBooking,
          status: 'cancelled',
        };
        mockBookingRepository.findById.mockResolvedValueOnce(cancelledBooking);

        // Act & Assert
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(/already.*cancelled/i);

        // Should not check event since already cancelled
        expect(mockEventRepository.findById).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Edge cases
    // =========================================================================
    describe('edge cases', () => {
      /**
       * Handle cancellation with single ticket
       */
      it('should handle cancellation with single ticket', async () => {
        // Arrange
        const singleTicketBooking: Booking = {
          ...mockConfirmedBooking,
          tickets: 1,
          totalPrice: 100.00,
        };
        mockBookingRepository.findById.mockResolvedValueOnce(singleTicketBooking);
        mockEventRepository.findById.mockResolvedValueOnce(mockEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce({
          ...mockEvent,
          seatsAvailable: 49, // 48 + 1
        });
        mockBookingRepository.updateStatus.mockResolvedValueOnce({
          ...singleTicketBooking,
          status: 'cancelled',
        });

        // Act
        await bookingService.cancelBooking(mockBookingId, mockUserId);

        // Assert
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(mockEventId, 1);
      });

      /**
       * Handle event not found during cancellation
       */
      it('should handle event not found during cancellation gracefully', async () => {
        // Arrange - booking exists but event doesn't
        mockBookingRepository.findById.mockResolvedValueOnce(mockConfirmedBooking);
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert - should still throw NotFoundError for event
        await expect(bookingService.cancelBooking(mockBookingId, mockUserId))
          .rejects
          .toThrow(NotFoundError);
      });
    });
  });
});
