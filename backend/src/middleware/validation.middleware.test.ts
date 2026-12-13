/**
 * Input Validation Middleware Tests
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the validation middleware for different request types.
 * 
 * Requirements covered:
 * - 4.3: Event validation - missing required fields
 * - 9.4: Booking validation - non-integer ticket count
 * - 10.4: Add seats validation - invalid seat count (zero, negative, non-integer)
 * 
 * Test categories:
 * 1. Registration validation (email, password, name)
 * 2. Event validation (event code, category, ticket price, seats available)
 * 3. Booking validation (tickets count)
 */

import { Request, Response, NextFunction } from 'express';
import {
  validateRegistration,
  validateEvent,
  validateBooking,
  handleValidationErrors,
} from './validation.middleware';

describe('Validation Middleware', () => {
  // Mock Express request, response, and next function
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup fresh mocks for each test
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnThis();

    mockRequest = {
      body: {},
    };

    mockResponse = {
      status: mockStatus,
      json: mockJson,
    };

    mockNext = jest.fn();
  });

  /**
   * Helper function to run validation chain and handle errors
   * This simulates express-validator's behavior
   */
  async function runValidation(
    validators: ((req: Request, res: Response, next: NextFunction) => void)[],
    req: Partial<Request>,
    res: Partial<Response>,
    next: jest.Mock
  ): Promise<void> {
    // Run each validator in sequence
    for (const validator of validators) {
      await new Promise<void>((resolve) => {
        validator(req as Request, res as Response, () => {
          resolve();
        });
      });
    }
    // Run the error handler
    handleValidationErrors(req as Request, res as Response, next);
  }

  /**
   * Registration Validation Tests
   */
  describe('validateRegistration', () => {
    describe('valid registration data', () => {
      it('should pass for valid registration data', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: 'password123',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith();
        expect(mockStatus).not.toHaveBeenCalled();
        expect(mockJson).not.toHaveBeenCalled();
      });
    });

    describe('email validation', () => {
      it('should reject missing email', async () => {
        // Arrange
        mockRequest.body = {
          password: 'password123',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/email/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject invalid email format', async () => {
        // Arrange
        mockRequest.body = {
          email: 'invalid-email',
          password: 'password123',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/email/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject email without @ symbol', async () => {
        // Arrange
        mockRequest.body = {
          email: 'testexample.com',
          password: 'password123',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject empty string email', async () => {
        // Arrange
        mockRequest.body = {
          email: '',
          password: 'password123',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('password validation', () => {
      it('should reject missing password', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/password/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject short password (< 8 chars)', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: '1234567', // 7 characters
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/password|8|characters/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should accept password with exactly 8 characters', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: '12345678', // Exactly 8 characters
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });

      it('should reject empty string password', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: '',
          name: 'John Doe',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('name validation', () => {
      it('should reject missing name', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: 'password123',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/name/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject empty string name', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: 'password123',
          name: '',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject whitespace-only name', async () => {
        // Arrange
        mockRequest.body = {
          email: 'test@example.com',
          password: 'password123',
          name: '   ',
        };

        // Act
        await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });
  });

  /**
   * Event Validation Tests
   */
  describe('validateEvent', () => {
    describe('valid event data', () => {
      it('should pass for valid event data', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith();
        expect(mockStatus).not.toHaveBeenCalled();
        expect(mockJson).not.toHaveBeenCalled();
      });

      it('should pass for all valid categories', async () => {
        const categories = ['concert', 'conference', 'sports', 'theatre'];
        
        for (const category of categories) {
          // Reset mocks for each iteration
          mockNext.mockClear();
          mockStatus.mockClear();
          
          mockRequest.body = {
            eventCode: 'EVT001',
            name: 'Test Event',
            venue: 'Test Venue',
            category,
            dateTime: '2025-12-31T20:00:00.000Z',
            ticketPrice: 50.0,
            seatsAvailable: 100,
          };

          await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

          expect(mockNext).toHaveBeenCalledTimes(1);
          expect(mockStatus).not.toHaveBeenCalled();
        }
      });
    });

    describe('eventCode validation', () => {
      it('should reject missing event code', async () => {
        // Arrange
        mockRequest.body = {
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/event\s?code/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject empty event code', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: '',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('category validation', () => {
      it('should reject invalid category', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'invalid-category',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/category|concert|conference|sports|theatre/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject missing category', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('ticketPrice validation', () => {
      it('should reject non-positive ticket price', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/ticket\s?price|positive/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject negative ticket price', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: -10,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should accept decimal ticket price', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 25.50,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });
    });

    describe('seatsAvailable validation', () => {
      it('should reject non-integer seats available', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100.5,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/seats|integer/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject zero seats available', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 0,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject negative seats available', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: -10,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should accept string number that can be parsed as integer', async () => {
        // Arrange - Testing that string inputs can be coerced
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: '50',
          seatsAvailable: '100',
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });
    });

    describe('name validation', () => {
      it('should reject missing event name', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          venue: 'Central Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('venue validation', () => {
      it('should reject missing venue', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          category: 'concert',
          dateTime: '2025-12-31T20:00:00.000Z',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('dateTime validation', () => {
      it('should reject missing dateTime', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject invalid dateTime format', async () => {
        // Arrange
        mockRequest.body = {
          eventCode: 'EVT001',
          name: 'Concert in the Park',
          venue: 'Central Park',
          category: 'concert',
          dateTime: 'not-a-date',
          ticketPrice: 50.0,
          seatsAvailable: 100,
        };

        // Act
        await runValidation(validateEvent, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });
  });

  /**
   * Booking Validation Tests
   */
  describe('validateBooking', () => {
    describe('valid booking data', () => {
      it('should pass for valid booking data', async () => {
        // Arrange
        mockRequest.body = {
          tickets: 2,
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith();
        expect(mockStatus).not.toHaveBeenCalled();
        expect(mockJson).not.toHaveBeenCalled();
      });

      it('should pass for single ticket', async () => {
        // Arrange
        mockRequest.body = {
          tickets: 1,
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });
    });

    describe('tickets validation', () => {
      it('should reject tickets less than 1', async () => {
        // Arrange
        mockRequest.body = {
          tickets: 0,
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/tickets?|at least 1|positive/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject negative tickets', async () => {
        // Arrange
        mockRequest.body = {
          tickets: -5,
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject non-integer tickets', async () => {
        // Arrange
        mockRequest.body = {
          tickets: 2.5,
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringMatching(/tickets?|integer/i),
            }),
          })
        );
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject missing tickets field', async () => {
        // Arrange
        mockRequest.body = {};

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should reject string that cannot be parsed as integer', async () => {
        // Arrange
        mockRequest.body = {
          tickets: 'two',
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should accept string number that can be parsed as integer', async () => {
        // Arrange - Testing that string inputs can be coerced
        mockRequest.body = {
          tickets: '5',
        };

        // Act
        await runValidation(validateBooking, mockRequest, mockResponse, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });
    });
  });

  /**
   * handleValidationErrors tests
   */
  describe('handleValidationErrors', () => {
    it('should call next() when no validation errors', async () => {
      // Arrange - Valid registration data
      mockRequest.body = {
        email: 'test@example.com',
        password: 'password123',
        name: 'John Doe',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockStatus).not.toHaveBeenCalled();
    });

    it('should return 400 with VALIDATION_ERROR code when validation fails', async () => {
      // Arrange - Invalid email
      mockRequest.body = {
        email: 'invalid',
        password: 'password123',
        name: 'John Doe',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
          }),
        })
      );
    });

    it('should include meaningful error message in response', async () => {
      // Arrange - Missing required field
      mockRequest.body = {
        email: 'test@example.com',
        // password is missing
        name: 'John Doe',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: expect.any(String),
          }),
        })
      );
      // The message should be meaningful, not empty
      const callArgs = mockJson.mock.calls[0][0];
      expect(callArgs.error.message.length).toBeGreaterThan(0);
    });
  });

  /**
   * Edge cases and integration tests
   */
  describe('edge cases', () => {
    it('should handle multiple validation errors', async () => {
      // Arrange - Multiple invalid fields
      mockRequest.body = {
        email: 'invalid',
        password: 'short',
        name: '',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should trim whitespace from string fields (registration)', async () => {
      // Arrange - Valid data with extra whitespace
      mockRequest.body = {
        email: '  test@example.com  ',
        password: 'password123',
        name: '  John Doe  ',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert - Should pass after trimming
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockStatus).not.toHaveBeenCalled();
    });

    it('should handle null values as missing', async () => {
      // Arrange
      mockRequest.body = {
        email: null,
        password: 'password123',
        name: 'John Doe',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should handle undefined values as missing', async () => {
      // Arrange
      mockRequest.body = {
        email: undefined,
        password: 'password123',
        name: 'John Doe',
      };

      // Act
      await runValidation(validateRegistration, mockRequest, mockResponse, mockNext);

      // Assert
      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
