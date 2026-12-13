/**
 * EventService Tests - Create Method
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the EventService.create() method.
 * 
 * Requirements covered:
 * - 4.1: Create new event with valid data and return event details with unique ID
 * - 4.2: Reject duplicate event code with ConflictError
 * - 4.3: Reject missing required fields with ValidationError
 * - 4.5: Validate category is one of: concert, conference, sports, theatre
 * - 4.6: Validate ticket price is a positive number
 * - 4.7: Validate seats available is a positive whole number
 * 
 * Task: 4.9 - Write tests for EventService create method with validation
 */

import { EventService, VALID_CATEGORIES } from './event.service';
import { EventRepository } from '../repositories/event.repository';
import { ValidationError, ConflictError, NotFoundError } from '../middleware/errors';
import { CreateEventDTO, UpdateEventDTO, Event, EventCategory, EventSearchCriteria } from '../models';

// Mock the EventRepository
jest.mock('../repositories/event.repository');

describe('EventService', () => {
  let eventService: EventService;
  let mockEventRepository: jest.Mocked<EventRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create a fresh mock instance for each test
    mockEventRepository = new EventRepository() as jest.Mocked<EventRepository>;
    
    // Setup default mock implementations
    mockEventRepository.create = jest.fn();
    mockEventRepository.findByEventCode = jest.fn();
    mockEventRepository.findById = jest.fn();
    mockEventRepository.findAllUpcoming = jest.fn();
    mockEventRepository.search = jest.fn();
    mockEventRepository.update = jest.fn();
    mockEventRepository.delete = jest.fn();
    mockEventRepository.updateSeats = jest.fn();
    
    // Create EventService with mocked repository
    eventService = new EventService(mockEventRepository);
  });

  describe('create', () => {
    const validCreateEventDTO: CreateEventDTO = {
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: '2024-12-15T10:00:00Z',
      ticketPrice: 150.00,
      seatsAvailable: 500,
    };

    const mockCreatedEvent: Event = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: new Date('2024-12-15T10:00:00Z'),
      ticketPrice: 150.00,
      seatsAvailable: 500,
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    // =========================================================================
    // Successful creation tests
    // =========================================================================
    describe('successful creation', () => {
      /**
       * Requirement 4.1: Create new event with valid data and return event details with unique ID
       */
      it('should create event and return event data', async () => {
        // Arrange
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null); // Event code not taken
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        const result = await eventService.create(validCreateEventDTO);

        // Assert
        expect(result).toBeDefined();
        expect(result.id).toBe(mockCreatedEvent.id);
        expect(result.eventCode).toBe(validCreateEventDTO.eventCode);
        expect(result.name).toBe(validCreateEventDTO.name);
        expect(result.venue).toBe(validCreateEventDTO.venue);
        expect(result.category).toBe(validCreateEventDTO.category);
        expect(result.ticketPrice).toBe(validCreateEventDTO.ticketPrice);
        expect(result.seatsAvailable).toBe(validCreateEventDTO.seatsAvailable);
        expect(result.createdAt).toBeDefined();
        expect(result.updatedAt).toBeDefined();
      });

      it('should call repository.create with correct data', async () => {
        // Arrange
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        await eventService.create(validCreateEventDTO);

        // Assert
        expect(mockEventRepository.create).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: validCreateEventDTO.eventCode.trim(),
            name: validCreateEventDTO.name.trim(),
            venue: validCreateEventDTO.venue.trim(),
            category: validCreateEventDTO.category,
            ticketPrice: validCreateEventDTO.ticketPrice,
            seatsAvailable: validCreateEventDTO.seatsAvailable,
          })
        );
      });

      it('should check for existing event code before creating', async () => {
        // Arrange
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        await eventService.create(validCreateEventDTO);

        // Assert
        expect(mockEventRepository.findByEventCode).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith(validCreateEventDTO.eventCode.trim());
      });
    });

    // =========================================================================
    // Conflict error tests (duplicate event code)
    // =========================================================================
    describe('conflict errors', () => {
      /**
       * Requirement 4.2: Reject duplicate event code with ConflictError
       */
      it('should throw ConflictError for duplicate event code', async () => {
        // Arrange
        const existingEvent: Event = {
          id: 'existing-event-id',
          eventCode: 'CONF2024',
          name: 'Existing Conference',
          venue: 'Other Venue',
          category: 'conference',
          dateTime: new Date('2024-11-15T10:00:00Z'),
          ticketPrice: 100.00,
          seatsAvailable: 300,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        // Use mockResolvedValue to ensure the mock returns for all calls
        mockEventRepository.findByEventCode.mockResolvedValue(existingEvent);

        // Act & Assert - both assertions use the same underlying behavior
        await expect(eventService.create(validCreateEventDTO))
          .rejects
          .toThrow(ConflictError);
        
        await expect(eventService.create(validCreateEventDTO))
          .rejects
          .toThrow(/event code.*already/i);
        
        // Verify repository.create was NOT called
        expect(mockEventRepository.create).not.toHaveBeenCalled();
      });

      it('should check event code uniqueness case-sensitively', async () => {
        // Arrange - Different case should be allowed (event codes are case-sensitive)
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        const result = await eventService.create(validCreateEventDTO);

        // Assert
        expect(result).toBeDefined();
        expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith('CONF2024');
      });
    });

    // =========================================================================
    // Validation error tests - category
    // =========================================================================
    describe('category validation', () => {
      /**
       * Requirement 4.5: Validate category is one of: concert, conference, sports, theatre
       */
      it('should throw ValidationError for invalid category', async () => {
        // Arrange
        const invalidCategoryData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: 'invalid-category' as EventCategory,
        };

        // Act & Assert
        await expect(eventService.create(invalidCategoryData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(invalidCategoryData))
          .rejects
          .toThrow(/category/i);
        
        // Verify repository was NOT called
        expect(mockEventRepository.create).not.toHaveBeenCalled();
      });

      it('should accept valid category: concert', async () => {
        // Arrange
        const concertData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: 'concert',
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          category: 'concert',
        });

        // Act
        const result = await eventService.create(concertData);

        // Assert
        expect(result.category).toBe('concert');
      });

      it('should accept valid category: conference', async () => {
        // Arrange
        const conferenceData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: 'conference',
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          category: 'conference',
        });

        // Act
        const result = await eventService.create(conferenceData);

        // Assert
        expect(result.category).toBe('conference');
      });

      it('should accept valid category: sports', async () => {
        // Arrange
        const sportsData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: 'sports',
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          category: 'sports',
        });

        // Act
        const result = await eventService.create(sportsData);

        // Assert
        expect(result.category).toBe('sports');
      });

      it('should accept valid category: theatre', async () => {
        // Arrange
        const theatreData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: 'theatre',
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          category: 'theatre',
        });

        // Act
        const result = await eventService.create(theatreData);

        // Assert
        expect(result.category).toBe('theatre');
      });

      it('should throw ValidationError for empty category', async () => {
        // Arrange
        const emptyCategoryData: CreateEventDTO = {
          ...validCreateEventDTO,
          category: '' as EventCategory,
        };

        // Act & Assert
        await expect(eventService.create(emptyCategoryData))
          .rejects
          .toThrow(ValidationError);
      });
    });

    // =========================================================================
    // Validation error tests - ticket price
    // =========================================================================
    describe('ticket price validation', () => {
      /**
       * Requirement 4.6: Validate ticket price is a positive number
       */
      it('should throw ValidationError for non-positive ticket price (zero)', async () => {
        // Arrange
        const zeroPriceData: CreateEventDTO = {
          ...validCreateEventDTO,
          ticketPrice: 0,
        };

        // Act & Assert
        await expect(eventService.create(zeroPriceData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(zeroPriceData))
          .rejects
          .toThrow(/ticket price.*positive/i);
        
        // Verify repository was NOT called
        expect(mockEventRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ValidationError for non-positive ticket price (negative)', async () => {
        // Arrange
        const negativePriceData: CreateEventDTO = {
          ...validCreateEventDTO,
          ticketPrice: -50,
        };

        // Act & Assert
        await expect(eventService.create(negativePriceData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(negativePriceData))
          .rejects
          .toThrow(/ticket price.*positive/i);
      });

      it('should accept positive ticket price', async () => {
        // Arrange
        const validPriceData: CreateEventDTO = {
          ...validCreateEventDTO,
          ticketPrice: 0.01, // Minimum positive price
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          ticketPrice: 0.01,
        });

        // Act
        const result = await eventService.create(validPriceData);

        // Assert
        expect(result.ticketPrice).toBe(0.01);
      });

      it('should accept decimal ticket price', async () => {
        // Arrange
        const decimalPriceData: CreateEventDTO = {
          ...validCreateEventDTO,
          ticketPrice: 99.99,
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          ticketPrice: 99.99,
        });

        // Act
        const result = await eventService.create(decimalPriceData);

        // Assert
        expect(result.ticketPrice).toBe(99.99);
      });
    });

    // =========================================================================
    // Validation error tests - seats available
    // =========================================================================
    describe('seats available validation', () => {
      /**
       * Requirement 4.7: Validate seats available is a positive whole number
       */
      it('should throw ValidationError for non-positive seats available (zero)', async () => {
        // Arrange
        const zeroSeatsData: CreateEventDTO = {
          ...validCreateEventDTO,
          seatsAvailable: 0,
        };

        // Act & Assert
        await expect(eventService.create(zeroSeatsData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(zeroSeatsData))
          .rejects
          .toThrow(/seats available.*positive/i);
        
        // Verify repository was NOT called
        expect(mockEventRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ValidationError for non-positive seats available (negative)', async () => {
        // Arrange
        const negativeSeatsData: CreateEventDTO = {
          ...validCreateEventDTO,
          seatsAvailable: -10,
        };

        // Act & Assert
        await expect(eventService.create(negativeSeatsData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(negativeSeatsData))
          .rejects
          .toThrow(/seats available.*positive/i);
      });

      it('should throw ValidationError for non-integer seats available (decimal)', async () => {
        // Arrange
        const decimalSeatsData: CreateEventDTO = {
          ...validCreateEventDTO,
          seatsAvailable: 100.5,
        };

        // Act & Assert
        await expect(eventService.create(decimalSeatsData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.create(decimalSeatsData))
          .rejects
          .toThrow(/seats available.*whole number|integer/i);
      });

      it('should accept positive whole number seats available', async () => {
        // Arrange
        const validSeatsData: CreateEventDTO = {
          ...validCreateEventDTO,
          seatsAvailable: 1, // Minimum valid seats
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          seatsAvailable: 1,
        });

        // Act
        const result = await eventService.create(validSeatsData);

        // Assert
        expect(result.seatsAvailable).toBe(1);
      });
    });

    // =========================================================================
    // Validation error tests - missing required fields
    // =========================================================================
    describe('missing required fields', () => {
      /**
       * Requirement 4.3: Reject missing required fields with ValidationError
       */
      it('should throw ValidationError for missing required fields - eventCode', async () => {
        // Arrange
        const missingEventCodeData = {
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
          category: 'conference' as EventCategory,
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingEventCodeData))
          .rejects
          .toThrow(ValidationError);
        
        // Verify repository was NOT called
        expect(mockEventRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ValidationError for missing required fields - name', async () => {
        // Arrange
        const missingNameData = {
          eventCode: 'CONF2024',
          venue: 'Convention Center',
          category: 'conference' as EventCategory,
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingNameData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for missing required fields - venue', async () => {
        // Arrange
        const missingVenueData = {
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          category: 'conference' as EventCategory,
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingVenueData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for missing required fields - category', async () => {
        // Arrange
        const missingCategoryData = {
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingCategoryData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for missing required fields - dateTime', async () => {
        // Arrange
        const missingDateTimeData = {
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
          category: 'conference' as EventCategory,
          ticketPrice: 150.00,
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingDateTimeData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for missing required fields - ticketPrice', async () => {
        // Arrange
        const missingTicketPriceData = {
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
          category: 'conference' as EventCategory,
          dateTime: '2024-12-15T10:00:00Z',
          seatsAvailable: 500,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingTicketPriceData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for missing required fields - seatsAvailable', async () => {
        // Arrange
        const missingSeatsData = {
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
          category: 'conference' as EventCategory,
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
        } as CreateEventDTO;

        // Act & Assert
        await expect(eventService.create(missingSeatsData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty string eventCode', async () => {
        // Arrange
        const emptyEventCodeData: CreateEventDTO = {
          ...validCreateEventDTO,
          eventCode: '',
        };

        // Act & Assert
        await expect(eventService.create(emptyEventCodeData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty string name', async () => {
        // Arrange
        const emptyNameData: CreateEventDTO = {
          ...validCreateEventDTO,
          name: '',
        };

        // Act & Assert
        await expect(eventService.create(emptyNameData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty string venue', async () => {
        // Arrange
        const emptyVenueData: CreateEventDTO = {
          ...validCreateEventDTO,
          venue: '',
        };

        // Act & Assert
        await expect(eventService.create(emptyVenueData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for whitespace-only eventCode', async () => {
        // Arrange
        const whitespaceEventCodeData: CreateEventDTO = {
          ...validCreateEventDTO,
          eventCode: '   ',
        };

        // Act & Assert
        await expect(eventService.create(whitespaceEventCodeData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for whitespace-only name', async () => {
        // Arrange
        const whitespaceNameData: CreateEventDTO = {
          ...validCreateEventDTO,
          name: '   ',
        };

        // Act & Assert
        await expect(eventService.create(whitespaceNameData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for whitespace-only venue', async () => {
        // Arrange
        const whitespaceVenueData: CreateEventDTO = {
          ...validCreateEventDTO,
          venue: '   ',
        };

        // Act & Assert
        await expect(eventService.create(whitespaceVenueData))
          .rejects
          .toThrow(ValidationError);
      });
    });

    // =========================================================================
    // Input normalization tests - trim and normalize
    // =========================================================================
    describe('input normalization', () => {
      /**
       * Input should be trimmed and normalized before storage
       */
      it('should trim and normalize input values', async () => {
        // Arrange
        const dataWithWhitespace: CreateEventDTO = {
          eventCode: '  CONF2024  ',
          name: '  Tech Conference 2024  ',
          venue: '  Convention Center  ',
          category: 'conference',
          dateTime: '2024-12-15T10:00:00Z',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce({
          ...mockCreatedEvent,
          eventCode: 'CONF2024',
          name: 'Tech Conference 2024',
          venue: 'Convention Center',
        });

        // Act
        await eventService.create(dataWithWhitespace);

        // Assert - verify repository.create was called with trimmed values
        expect(mockEventRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: 'CONF2024',
            name: 'Tech Conference 2024',
            venue: 'Convention Center',
          })
        );
      });

      it('should check event code uniqueness with trimmed value', async () => {
        // Arrange
        const dataWithWhitespace: CreateEventDTO = {
          ...validCreateEventDTO,
          eventCode: '  CONF2024  ',
        };
        
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        await eventService.create(dataWithWhitespace);

        // Assert - findByEventCode should be called with trimmed value
        expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith('CONF2024');
      });
    });

    // =========================================================================
    // dateTime validation tests
    // =========================================================================
    describe('dateTime validation', () => {
      it('should throw ValidationError for invalid dateTime format', async () => {
        // Arrange
        const invalidDateTimeData: CreateEventDTO = {
          ...validCreateEventDTO,
          dateTime: 'not-a-valid-date',
        };

        // Act & Assert
        await expect(eventService.create(invalidDateTimeData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should accept valid ISO date string', async () => {
        // Arrange
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.create.mockResolvedValueOnce(mockCreatedEvent);

        // Act
        const result = await eventService.create(validCreateEventDTO);

        // Assert
        expect(result).toBeDefined();
        expect(result.dateTime).toBeInstanceOf(Date);
      });
    });
  });

  // =========================================================================
  // Export verification - VALID_CATEGORIES constant
  // =========================================================================
  describe('VALID_CATEGORIES constant', () => {
    it('should export all valid event categories', () => {
      expect(VALID_CATEGORIES).toBeDefined();
      expect(VALID_CATEGORIES).toContain('concert');
      expect(VALID_CATEGORIES).toContain('conference');
      expect(VALID_CATEGORIES).toContain('sports');
      expect(VALID_CATEGORIES).toContain('theatre');
      expect(VALID_CATEGORIES.length).toBe(4);
    });
  });

  // =========================================================================
  // findAllUpcoming() method tests
  // =========================================================================
  /**
   * Tests for EventService.findAllUpcoming() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * 
   * Requirements covered:
   * - 5.1: Return all events whose date/time is in the future
   * - 5.2: Return events sorted by date/time ascending (soonest first)
   * - 5.3: Include all event fields (id, event code, name, venue, category, date/time, ticket price, seats available)
   * 
   * Task: 4.11 - Write tests for EventService findAllUpcoming and search
   */
  describe('findAllUpcoming', () => {
    // Sample mock events for testing
    const futureDate1 = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
    const futureDate2 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days from now
    const futureDate3 = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000); // 21 days from now

    const mockUpcomingEvents: Event[] = [
      {
        id: 'event-1',
        eventCode: 'CONF2024',
        name: 'Tech Conference 2024',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate1,
        ticketPrice: 150.00,
        seatsAvailable: 500,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'event-2',
        eventCode: 'ROCK2024',
        name: 'Rock Concert',
        venue: 'Stadium Arena',
        category: 'concert',
        dateTime: futureDate2,
        ticketPrice: 75.00,
        seatsAvailable: 1000,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'event-3',
        eventCode: 'SPORTS2024',
        name: 'Football Match',
        venue: 'City Stadium',
        category: 'sports',
        dateTime: futureDate3,
        ticketPrice: 50.00,
        seatsAvailable: 2000,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    /**
     * Requirement 5.1: Return all events whose date/time is in the future
     */
    it('should return all upcoming events', async () => {
      // Arrange
      mockEventRepository.findAllUpcoming.mockResolvedValueOnce(mockUpcomingEvents);

      // Act
      const result = await eventService.findAllUpcoming();

      // Assert
      expect(result).toBeDefined();
      expect(result.length).toBe(3);
      expect(result).toEqual(mockUpcomingEvents);
    });

    /**
     * Requirement 5.2: Return events sorted by date/time ascending (soonest first)
     */
    it('should return events sorted by date (soonest first)', async () => {
      // Arrange - events are already sorted by date in mock
      mockEventRepository.findAllUpcoming.mockResolvedValueOnce(mockUpcomingEvents);

      // Act
      const result = await eventService.findAllUpcoming();

      // Assert - verify the events are in correct order (soonest first)
      expect(result.length).toBeGreaterThanOrEqual(3);
      expect(result[0]!.dateTime.getTime()).toBeLessThanOrEqual(result[1]!.dateTime.getTime());
      expect(result[1]!.dateTime.getTime()).toBeLessThanOrEqual(result[2]!.dateTime.getTime());
    });

    /**
     * Should return empty array when no upcoming events exist
     */
    it('should return empty array when no upcoming events', async () => {
      // Arrange
      mockEventRepository.findAllUpcoming.mockResolvedValueOnce([]);

      // Act
      const result = await eventService.findAllUpcoming();

      // Assert
      expect(result).toBeDefined();
      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    /**
     * Should delegate to repository.findAllUpcoming
     */
    it('should call repository.findAllUpcoming', async () => {
      // Arrange
      mockEventRepository.findAllUpcoming.mockResolvedValueOnce(mockUpcomingEvents);

      // Act
      await eventService.findAllUpcoming();

      // Assert
      expect(mockEventRepository.findAllUpcoming).toHaveBeenCalledTimes(1);
      expect(mockEventRepository.findAllUpcoming).toHaveBeenCalledWith();
    });
  });

  // =========================================================================
  // search() method tests
  // =========================================================================
  /**
   * Tests for EventService.search() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * 
   * Requirements covered:
   * - 6.1: Return events whose name contains the search term (case-insensitive)
   * - 6.2: Return events at the specified venue
   * - 6.3: Return events in the specified category
   * - 6.4: Return events within that date range
   * - 6.5: Return events with ticket prices within that range
   * - 6.6: Return events matching all specified criteria (AND logic)
   * 
   * Task: 4.11 - Write tests for EventService findAllUpcoming and search
   */
  describe('search', () => {
    const futureDate1 = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const futureDate2 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const mockSearchResults: Event[] = [
      {
        id: 'event-1',
        eventCode: 'CONF2024',
        name: 'Tech Conference 2024',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate1,
        ticketPrice: 150.00,
        seatsAvailable: 500,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'event-2',
        eventCode: 'CONF2025',
        name: 'Developer Summit 2025',
        venue: 'Convention Center',
        category: 'conference',
        dateTime: futureDate2,
        ticketPrice: 200.00,
        seatsAvailable: 300,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    /**
     * Requirement 6.1-6.6: Return events matching search criteria
     */
    it('should return events matching search criteria', async () => {
      // Arrange
      const searchCriteria: EventSearchCriteria = { name: 'Conference' };
      mockEventRepository.search.mockResolvedValueOnce(mockSearchResults);

      // Act
      const result = await eventService.search(searchCriteria);

      // Assert
      expect(result).toBeDefined();
      expect(result.length).toBe(2);
      expect(result).toEqual(mockSearchResults);
    });

    /**
     * Should delegate to repository.search with correct criteria
     */
    it('should pass criteria to repository.search', async () => {
      // Arrange
      const searchCriteria: EventSearchCriteria = {
        name: 'Tech',
        venue: 'Convention Center',
        category: 'conference',
      };
      mockEventRepository.search.mockResolvedValueOnce(mockSearchResults);

      // Act
      await eventService.search(searchCriteria);

      // Assert
      expect(mockEventRepository.search).toHaveBeenCalledTimes(1);
      expect(mockEventRepository.search).toHaveBeenCalledWith(searchCriteria);
    });

    /**
     * Should return empty array when no events match criteria
     */
    it('should return empty array when no events match', async () => {
      // Arrange
      const searchCriteria: EventSearchCriteria = { name: 'NonExistentEvent' };
      mockEventRepository.search.mockResolvedValueOnce([]);

      // Act
      const result = await eventService.search(searchCriteria);

      // Assert
      expect(result).toBeDefined();
      expect(result).toEqual([]);
      expect(result.length).toBe(0);
    });

    /**
     * Requirement 6.6: Return events matching multiple criteria (AND logic)
     */
    it('should handle multiple search criteria', async () => {
      // Arrange
      const multiCriteria: EventSearchCriteria = {
        name: 'Conference',
        venue: 'Convention Center',
        category: 'conference',
        minPrice: 100,
        maxPrice: 250,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      };
      mockEventRepository.search.mockResolvedValueOnce(mockSearchResults);

      // Act
      const result = await eventService.search(multiCriteria);

      // Assert
      expect(result).toBeDefined();
      expect(mockEventRepository.search).toHaveBeenCalledWith(multiCriteria);
    });

    /**
     * Should handle search with empty criteria
     */
    it('should handle search with empty criteria', async () => {
      // Arrange
      const emptyCriteria: EventSearchCriteria = {};
      mockEventRepository.search.mockResolvedValueOnce(mockSearchResults);

      // Act
      const result = await eventService.search(emptyCriteria);

      // Assert
      expect(result).toBeDefined();
      expect(mockEventRepository.search).toHaveBeenCalledWith(emptyCriteria);
    });
  });

  // =========================================================================
  // update() method tests
  // =========================================================================
  /**
   * Tests for EventService.update() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * Tests should FAIL until Task 4.14 implements the method.
   * 
   * Requirements covered:
   * - 7.1: Update event and return updated details
   * - 7.2: Reject update to duplicate event code
   * - 7.4: Return not found error for non-existent event
   * 
   * Task: 4.13 - Write tests for EventService update method with event code uniqueness
   */
  describe('update', () => {
    const existingEventId = '123e4567-e89b-12d3-a456-426614174000';
    
    const existingEvent: Event = {
      id: existingEventId,
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: new Date('2024-12-15T10:00:00Z'),
      ticketPrice: 150.00,
      seatsAvailable: 500,
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    const validUpdateDTO: UpdateEventDTO = {
      name: 'Updated Tech Conference 2024',
      venue: 'Updated Convention Center',
      ticketPrice: 175.00,
    };

    const updatedEvent: Event = {
      ...existingEvent,
      name: 'Updated Tech Conference 2024',
      venue: 'Updated Convention Center',
      ticketPrice: 175.00,
      updatedAt: new Date('2024-06-01T00:00:00Z'),
    };

    // =========================================================================
    // Successful update tests
    // =========================================================================
    describe('successful update', () => {
      /**
       * Requirement 7.1: Update event and return updated data
       */
      it('should update event and return updated data', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedEvent);

        // Act
        const result = await eventService.update(existingEventId, validUpdateDTO);

        // Assert
        expect(result).toBeDefined();
        expect(result.id).toBe(existingEventId);
        expect(result.name).toBe(validUpdateDTO.name);
        expect(result.venue).toBe(validUpdateDTO.venue);
        expect(result.ticketPrice).toBe(validUpdateDTO.ticketPrice);
        // Unchanged fields should remain
        expect(result.eventCode).toBe(existingEvent.eventCode);
        expect(result.category).toBe(existingEvent.category);
      });

      it('should call repository.update with correct data', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedEvent);

        // Act
        await eventService.update(existingEventId, validUpdateDTO);

        // Assert
        expect(mockEventRepository.update).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.update).toHaveBeenCalledWith(
          existingEventId,
          expect.objectContaining({
            name: 'Updated Tech Conference 2024',
            venue: 'Updated Convention Center',
            ticketPrice: 175.00,
          })
        );
      });

      it('should check event exists before updating', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedEvent);

        // Act
        await eventService.update(existingEventId, validUpdateDTO);

        // Assert
        expect(mockEventRepository.findById).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.findById).toHaveBeenCalledWith(existingEventId);
      });
    });

    // =========================================================================
    // Not found error tests
    // =========================================================================
    describe('not found errors', () => {
      /**
       * Requirement 7.4: Return not found error for non-existent event
       */
      it('should throw NotFoundError for non-existent event', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(eventService.update(nonExistentId, validUpdateDTO))
          .rejects
          .toThrow(NotFoundError);
        
        await expect(eventService.update(nonExistentId, validUpdateDTO))
          .rejects
          .toThrow(/not found/i);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Conflict error tests (duplicate event code)
    // =========================================================================
    describe('conflict errors', () => {
      /**
       * Requirement 7.2: Reject update to duplicate event code
       */
      it('should throw ConflictError when updating to duplicate event code', async () => {
        // Arrange
        const anotherEvent: Event = {
          id: 'another-event-id',
          eventCode: 'ROCK2024',
          name: 'Rock Concert',
          venue: 'Stadium',
          category: 'concert',
          dateTime: new Date('2024-12-20T18:00:00Z'),
          ticketPrice: 75.00,
          seatsAvailable: 1000,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const updateWithDuplicateCode: UpdateEventDTO = {
          eventCode: 'ROCK2024', // Already exists on another event
        };

        // Use mockResolvedValue instead of mockResolvedValueOnce for multiple assertions
        mockEventRepository.findById.mockResolvedValue(existingEvent);
        mockEventRepository.findByEventCode.mockResolvedValue(anotherEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithDuplicateCode))
          .rejects
          .toThrow(ConflictError);
        
        await expect(eventService.update(existingEventId, updateWithDuplicateCode))
          .rejects
          .toThrow(/event code.*already/i);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });

      /**
       * Should allow keeping the same event code (update to same value)
       */
      it('should allow keeping same event code', async () => {
        // Arrange
        const updateWithSameCode: UpdateEventDTO = {
          eventCode: 'CONF2024', // Same as existing event
          name: 'Updated Conference Name',
        };

        const updatedWithSameCode: Event = {
          ...existingEvent,
          name: 'Updated Conference Name',
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.findByEventCode.mockResolvedValueOnce(existingEvent); // Returns the same event
        mockEventRepository.update.mockResolvedValueOnce(updatedWithSameCode);

        // Act
        const result = await eventService.update(existingEventId, updateWithSameCode);

        // Assert
        expect(result).toBeDefined();
        expect(result.eventCode).toBe('CONF2024');
        expect(result.name).toBe('Updated Conference Name');
        expect(mockEventRepository.update).toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation error tests - event code
    // =========================================================================
    describe('event code validation', () => {
      /**
       * Should throw ValidationError when updating event code to empty
       */
      it('should validate event code is not empty when updating', async () => {
        // Arrange
        const updateWithEmptyCode: UpdateEventDTO = {
          eventCode: '',
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithEmptyCode))
          .rejects
          .toThrow(ValidationError);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });

      /**
       * Should throw ValidationError for whitespace-only event code
       */
      it('should validate event code is not whitespace-only when updating', async () => {
        // Arrange
        const updateWithWhitespaceCode: UpdateEventDTO = {
          eventCode: '   ',
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithWhitespaceCode))
          .rejects
          .toThrow(ValidationError);
      });
    });

    // =========================================================================
    // Validation error tests - category
    // =========================================================================
    describe('category validation', () => {
      /**
       * Should throw ValidationError for invalid category when updating
       */
      it('should validate category when updating', async () => {
        // Arrange
        const updateWithInvalidCategory: UpdateEventDTO = {
          category: 'invalid-category' as EventCategory,
        };

        // Use mockResolvedValue instead of mockResolvedValueOnce for multiple assertions
        mockEventRepository.findById.mockResolvedValue(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithInvalidCategory))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.update(existingEventId, updateWithInvalidCategory))
          .rejects
          .toThrow(/category/i);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });

      /**
       * Should accept valid category when updating
       */
      it('should accept valid category when updating', async () => {
        // Arrange
        const updateWithValidCategory: UpdateEventDTO = {
          category: 'sports',
        };

        const updatedWithCategory: Event = {
          ...existingEvent,
          category: 'sports',
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedWithCategory);

        // Act
        const result = await eventService.update(existingEventId, updateWithValidCategory);

        // Assert
        expect(result).toBeDefined();
        expect(result.category).toBe('sports');
      });
    });

    // =========================================================================
    // Validation error tests - ticket price
    // =========================================================================
    describe('ticket price validation', () => {
      /**
       * Should throw ValidationError for non-positive ticket price when updating
       */
      it('should validate ticket price when updating', async () => {
        // Arrange
        const updateWithZeroPrice: UpdateEventDTO = {
          ticketPrice: 0,
        };

        // Use mockResolvedValue instead of mockResolvedValueOnce for multiple assertions
        mockEventRepository.findById.mockResolvedValue(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithZeroPrice))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.update(existingEventId, updateWithZeroPrice))
          .rejects
          .toThrow(/ticket price.*positive/i);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });

      /**
       * Should throw ValidationError for negative ticket price when updating
       */
      it('should reject negative ticket price when updating', async () => {
        // Arrange
        const updateWithNegativePrice: UpdateEventDTO = {
          ticketPrice: -50,
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithNegativePrice))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should accept positive ticket price when updating
       */
      it('should accept positive ticket price when updating', async () => {
        // Arrange
        const updateWithValidPrice: UpdateEventDTO = {
          ticketPrice: 99.99,
        };

        const updatedWithPrice: Event = {
          ...existingEvent,
          ticketPrice: 99.99,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedWithPrice);

        // Act
        const result = await eventService.update(existingEventId, updateWithValidPrice);

        // Assert
        expect(result).toBeDefined();
        expect(result.ticketPrice).toBe(99.99);
      });
    });

    // =========================================================================
    // Validation error tests - seats available
    // =========================================================================
    describe('seats available validation', () => {
      /**
       * Should throw ValidationError for non-positive seats available when updating
       */
      it('should validate seats available when updating', async () => {
        // Arrange
        const updateWithZeroSeats: UpdateEventDTO = {
          seatsAvailable: 0,
        };

        // Use mockResolvedValue instead of mockResolvedValueOnce for multiple assertions
        mockEventRepository.findById.mockResolvedValue(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithZeroSeats))
          .rejects
          .toThrow(ValidationError);
        
        await expect(eventService.update(existingEventId, updateWithZeroSeats))
          .rejects
          .toThrow(/seats available.*positive/i);
        
        // Verify repository.update was NOT called
        expect(mockEventRepository.update).not.toHaveBeenCalled();
      });

      /**
       * Should throw ValidationError for negative seats available when updating
       */
      it('should reject negative seats available when updating', async () => {
        // Arrange
        const updateWithNegativeSeats: UpdateEventDTO = {
          seatsAvailable: -10,
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithNegativeSeats))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should throw ValidationError for decimal seats available when updating
       */
      it('should reject decimal seats available when updating', async () => {
        // Arrange
        const updateWithDecimalSeats: UpdateEventDTO = {
          seatsAvailable: 100.5,
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithDecimalSeats))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should accept positive whole number seats available when updating
       */
      it('should accept positive whole number seats available when updating', async () => {
        // Arrange
        const updateWithValidSeats: UpdateEventDTO = {
          seatsAvailable: 1000,
        };

        const updatedWithSeats: Event = {
          ...existingEvent,
          seatsAvailable: 1000,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedWithSeats);

        // Act
        const result = await eventService.update(existingEventId, updateWithValidSeats);

        // Assert
        expect(result).toBeDefined();
        expect(result.seatsAvailable).toBe(1000);
      });
    });

    // =========================================================================
    // Partial update tests
    // =========================================================================
    describe('partial updates', () => {
      /**
       * Should allow partial updates (only update provided fields)
       */
      it('should allow partial updates (only update provided fields)', async () => {
        // Arrange
        const partialUpdate: UpdateEventDTO = {
          name: 'Only Name Updated',
        };

        const partiallyUpdatedEvent: Event = {
          ...existingEvent,
          name: 'Only Name Updated',
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(partiallyUpdatedEvent);

        // Act
        const result = await eventService.update(existingEventId, partialUpdate);

        // Assert
        expect(result).toBeDefined();
        expect(result.name).toBe('Only Name Updated');
        // Other fields should remain unchanged
        expect(result.eventCode).toBe(existingEvent.eventCode);
        expect(result.venue).toBe(existingEvent.venue);
        expect(result.category).toBe(existingEvent.category);
        expect(result.ticketPrice).toBe(existingEvent.ticketPrice);
        expect(result.seatsAvailable).toBe(existingEvent.seatsAvailable);
      });

      /**
       * Should handle update with no fields provided
       */
      it('should handle update with empty update object', async () => {
        // Arrange
        const emptyUpdate: UpdateEventDTO = {};

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(existingEvent);

        // Act
        const result = await eventService.update(existingEventId, emptyUpdate);

        // Assert
        expect(result).toBeDefined();
        expect(result).toEqual(existingEvent);
      });
    });

    // =========================================================================
    // Input normalization tests - trim string values
    // =========================================================================
    describe('input normalization', () => {
      /**
       * Should trim string values when updating
       */
      it('should trim string values when updating', async () => {
        // Arrange
        const updateWithWhitespace: UpdateEventDTO = {
          eventCode: '  NEWCODE2024  ',
          name: '  Updated Name  ',
          venue: '  Updated Venue  ',
        };

        const trimmedUpdatedEvent: Event = {
          ...existingEvent,
          eventCode: 'NEWCODE2024',
          name: 'Updated Name',
          venue: 'Updated Venue',
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null); // New code doesn't exist
        mockEventRepository.update.mockResolvedValueOnce(trimmedUpdatedEvent);

        // Act
        await eventService.update(existingEventId, updateWithWhitespace);

        // Assert - verify repository.update was called with trimmed values
        expect(mockEventRepository.update).toHaveBeenCalledWith(
          existingEventId,
          expect.objectContaining({
            eventCode: 'NEWCODE2024',
            name: 'Updated Name',
            venue: 'Updated Venue',
          })
        );
      });

      /**
       * Should check event code uniqueness with trimmed value
       */
      it('should check event code uniqueness with trimmed value when updating', async () => {
        // Arrange
        const updateWithWhitespaceCode: UpdateEventDTO = {
          eventCode: '  NEWCODE2024  ',
        };

        const trimmedUpdatedEvent: Event = {
          ...existingEvent,
          eventCode: 'NEWCODE2024',
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.findByEventCode.mockResolvedValueOnce(null);
        mockEventRepository.update.mockResolvedValueOnce(trimmedUpdatedEvent);

        // Act
        await eventService.update(existingEventId, updateWithWhitespaceCode);

        // Assert - findByEventCode should be called with trimmed value
        expect(mockEventRepository.findByEventCode).toHaveBeenCalledWith('NEWCODE2024');
      });
    });

    // =========================================================================
    // dateTime validation tests
    // =========================================================================
    describe('dateTime validation', () => {
      /**
       * Should throw ValidationError for invalid dateTime format when updating
       */
      it('should validate dateTime format when updating', async () => {
        // Arrange
        const updateWithInvalidDateTime: UpdateEventDTO = {
          dateTime: 'not-a-valid-date',
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.update(existingEventId, updateWithInvalidDateTime))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should accept valid ISO date string when updating
       */
      it('should accept valid dateTime when updating', async () => {
        // Arrange
        const newDateTime = '2025-06-15T14:00:00Z';
        const updateWithValidDateTime: UpdateEventDTO = {
          dateTime: newDateTime,
        };

        const updatedWithDateTime: Event = {
          ...existingEvent,
          dateTime: new Date(newDateTime),
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.update.mockResolvedValueOnce(updatedWithDateTime);

        // Act
        const result = await eventService.update(existingEventId, updateWithValidDateTime);

        // Assert
        expect(result).toBeDefined();
        expect(result.dateTime).toEqual(new Date(newDateTime));
      });
    });
  });

  // =========================================================================
  // delete() method tests
  // =========================================================================
  /**
   * Tests for EventService.delete() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * Tests should FAIL until Task 4.16 implements the method.
   * 
   * Requirements covered:
   * - 8.1: Remove the event and return success confirmation
   * - 8.3: Return not found error for non-existent event
   * 
   * Task: 4.15 - Write tests for EventService delete method
   */
  describe('delete', () => {
    const existingEventId = '123e4567-e89b-12d3-a456-426614174000';
    
    const existingEvent: Event = {
      id: existingEventId,
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: new Date('2024-12-15T10:00:00Z'),
      ticketPrice: 150.00,
      seatsAvailable: 500,
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    // =========================================================================
    // Successful deletion tests
    // =========================================================================
    describe('successful deletion', () => {
      /**
       * Requirement 8.1: Delete event successfully
       */
      it('should delete event successfully', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.delete.mockResolvedValueOnce(undefined);

        // Act & Assert - should not throw any errors
        await expect(eventService.delete(existingEventId)).resolves.not.toThrow();
      });

      /**
       * Requirement 8.1: Should call repository.delete with correct id
       */
      it('should call repository.delete with correct id', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.delete.mockResolvedValueOnce(undefined);

        // Act
        await eventService.delete(existingEventId);

        // Assert
        expect(mockEventRepository.delete).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.delete).toHaveBeenCalledWith(existingEventId);
      });

      /**
       * Should check event exists before deleting
       */
      it('should check event exists before deleting', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.delete.mockResolvedValueOnce(undefined);

        // Act
        await eventService.delete(existingEventId);

        // Assert
        expect(mockEventRepository.findById).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.findById).toHaveBeenCalledWith(existingEventId);
      });

      /**
       * Should not return any data (void)
       */
      it('should not return any data (void)', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.delete.mockResolvedValueOnce(undefined);

        // Act
        const result = await eventService.delete(existingEventId);

        // Assert
        expect(result).toBeUndefined();
      });
    });

    // =========================================================================
    // Not found error tests
    // =========================================================================
    describe('not found errors', () => {
      /**
       * Requirement 8.3: Throw NotFoundError for non-existent event
       */
      it('should throw NotFoundError for non-existent event', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(eventService.delete(nonExistentId))
          .rejects
          .toThrow(NotFoundError);
      });

      /**
       * Should provide meaningful error message for non-existent event
       */
      it('should provide meaningful error message for non-existent event', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(eventService.delete(nonExistentId))
          .rejects
          .toThrow(/not found/i);
      });

      /**
       * Should NOT call repository.delete when event doesn't exist
       */
      it('should NOT call repository.delete when event does not exist', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        try {
          await eventService.delete(nonExistentId);
        } catch {
          // Expected to throw
        }

        // Verify repository.delete was NOT called
        expect(mockEventRepository.delete).not.toHaveBeenCalled();
      });
    });
  });

  // =========================================================================
  // addSeats() method tests
  // =========================================================================
  /**
   * Tests for EventService.addSeats() method
   * 
   * TDD Red Phase: These tests are written FIRST before the implementation.
   * Tests should FAIL until Task 4.18 implements the method.
   * 
   * Requirements covered:
   * - 10.1: Increase event's seats available by the specified amount
   * - 10.3: Return not found error for non-existent event
   * - 10.4: Reject request with invalid seat count (zero, negative, or non-integer)
   * 
   * Task: 4.17 - Write tests for EventService addSeats method
   */
  describe('addSeats', () => {
    const existingEventId = '123e4567-e89b-12d3-a456-426614174000';
    
    const existingEvent: Event = {
      id: existingEventId,
      eventCode: 'CONF2024',
      name: 'Tech Conference 2024',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: new Date('2024-12-15T10:00:00Z'),
      ticketPrice: 150.00,
      seatsAvailable: 500,
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    // =========================================================================
    // Successful seat addition tests
    // =========================================================================
    describe('successful seat addition', () => {
      /**
       * Requirement 10.1: Add seats and return updated event
       */
      it('should add seats and return updated event', async () => {
        // Arrange
        const seatsToAdd = 100;
        const updatedEvent: Event = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + seatsToAdd,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce(updatedEvent);

        // Act
        const result = await eventService.addSeats(existingEventId, seatsToAdd);

        // Assert
        expect(result).toBeDefined();
        expect(result.id).toBe(existingEventId);
        expect(result.seatsAvailable).toBe(600); // 500 + 100
      });

      /**
       * Requirement 10.1: Should call repository.updateSeats with positive delta
       */
      it('should call repository.updateSeats with positive delta', async () => {
        // Arrange
        const seatsToAdd = 50;
        const updatedEvent: Event = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + seatsToAdd,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce(updatedEvent);

        // Act
        await eventService.addSeats(existingEventId, seatsToAdd);

        // Assert
        expect(mockEventRepository.updateSeats).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.updateSeats).toHaveBeenCalledWith(existingEventId, seatsToAdd);
      });

      /**
       * Should check event exists before adding seats
       */
      it('should check event exists before adding seats', async () => {
        // Arrange
        const seatsToAdd = 25;
        const updatedEvent: Event = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + seatsToAdd,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce(updatedEvent);

        // Act
        await eventService.addSeats(existingEventId, seatsToAdd);

        // Assert
        expect(mockEventRepository.findById).toHaveBeenCalledTimes(1);
        expect(mockEventRepository.findById).toHaveBeenCalledWith(existingEventId);
      });

      /**
       * Should handle adding a large number of seats
       */
      it('should handle adding a large number of seats', async () => {
        // Arrange
        const seatsToAdd = 10000;
        const updatedEvent: Event = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + seatsToAdd,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce(updatedEvent);

        // Act
        const result = await eventService.addSeats(existingEventId, seatsToAdd);

        // Assert
        expect(result.seatsAvailable).toBe(10500); // 500 + 10000
      });

      /**
       * Should handle adding minimum valid seats (1)
       */
      it('should handle adding minimum valid seats (1)', async () => {
        // Arrange
        const seatsToAdd = 1;
        const updatedEvent: Event = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + seatsToAdd,
          updatedAt: new Date(),
        };

        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);
        mockEventRepository.updateSeats.mockResolvedValueOnce(updatedEvent);

        // Act
        const result = await eventService.addSeats(existingEventId, seatsToAdd);

        // Assert
        expect(result.seatsAvailable).toBe(501); // 500 + 1
      });
    });

    // =========================================================================
    // Not found error tests
    // =========================================================================
    describe('not found errors', () => {
      /**
       * Requirement 10.3: Throw NotFoundError for non-existent event
       */
      it('should throw NotFoundError for non-existent event', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(eventService.addSeats(nonExistentId, 100))
          .rejects
          .toThrow(NotFoundError);
      });

      /**
       * Should provide meaningful error message for non-existent event
       */
      it('should provide meaningful error message for non-existent event', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        await expect(eventService.addSeats(nonExistentId, 100))
          .rejects
          .toThrow(/not found/i);
      });

      /**
       * Should NOT call repository.updateSeats when event doesn't exist
       */
      it('should NOT call repository.updateSeats when event does not exist', async () => {
        // Arrange
        const nonExistentId = 'non-existent-id';
        mockEventRepository.findById.mockResolvedValueOnce(null);

        // Act & Assert
        try {
          await eventService.addSeats(nonExistentId, 100);
        } catch {
          // Expected to throw
        }

        // Verify repository.updateSeats was NOT called
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation error tests - zero seats
    // =========================================================================
    describe('validation errors - zero seats', () => {
      /**
       * Requirement 10.4: Reject request with zero seats
       */
      it('should throw ValidationError for zero seats', async () => {
        // Arrange - event exists check comes first
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, 0))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should NOT call repository.updateSeats for zero seats
       */
      it('should NOT call repository.updateSeats for zero seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        try {
          await eventService.addSeats(existingEventId, 0);
        } catch {
          // Expected to throw
        }

        // Verify repository.updateSeats was NOT called
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation error tests - negative seats
    // =========================================================================
    describe('validation errors - negative seats', () => {
      /**
       * Requirement 10.4: Reject request with negative seats
       */
      it('should throw ValidationError for negative seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, -10))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should provide meaningful error message for negative seats
       */
      it('should provide meaningful error message for negative seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, -50))
          .rejects
          .toThrow(/positive|invalid|seats/i);
      });

      /**
       * Should NOT call repository.updateSeats for negative seats
       */
      it('should NOT call repository.updateSeats for negative seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        try {
          await eventService.addSeats(existingEventId, -100);
        } catch {
          // Expected to throw
        }

        // Verify repository.updateSeats was NOT called
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });
    });

    // =========================================================================
    // Validation error tests - non-integer seats
    // =========================================================================
    describe('validation errors - non-integer seats', () => {
      /**
       * Requirement 10.4: Reject request with non-integer seats (decimal)
       */
      it('should throw ValidationError for non-integer seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, 10.5))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should provide meaningful error message for non-integer seats
       */
      it('should provide meaningful error message for non-integer seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, 25.75))
          .rejects
          .toThrow(/whole number|integer|positive/i);
      });

      /**
       * Should NOT call repository.updateSeats for non-integer seats
       */
      it('should NOT call repository.updateSeats for non-integer seats', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        try {
          await eventService.addSeats(existingEventId, 1.1);
        } catch {
          // Expected to throw
        }

        // Verify repository.updateSeats was NOT called
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });

      /**
       * Should reject very small decimal values
       */
      it('should reject very small decimal values', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, 0.001))
          .rejects
          .toThrow(ValidationError);
      });
    });

    // =========================================================================
    // Validation error tests - seats is provided
    // =========================================================================
    describe('validation errors - seats parameter', () => {
      /**
       * Should validate seats is provided (undefined)
       */
      it('should validate seats is provided', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, undefined as unknown as number))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should validate seats is provided (null)
       */
      it('should validate seats is not null', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        await expect(eventService.addSeats(existingEventId, null as unknown as number))
          .rejects
          .toThrow(ValidationError);
      });

      /**
       * Should NOT call repository.updateSeats when seats is not provided
       */
      it('should NOT call repository.updateSeats when seats is not provided', async () => {
        // Arrange
        mockEventRepository.findById.mockResolvedValueOnce(existingEvent);

        // Act & Assert
        try {
          await eventService.addSeats(existingEventId, undefined as unknown as number);
        } catch {
          // Expected to throw
        }

        // Verify repository.updateSeats was NOT called
        expect(mockEventRepository.updateSeats).not.toHaveBeenCalled();
      });
    });
  });
});
