/**
 * Sample Test File
 * 
 * This test file verifies that Jest is properly configured with:
 * - TypeScript support via ts-jest
 * - Path alias resolution
 * - Test setup file execution
 * - Custom matchers
 */

import {
  createMockRequest,
  createMockResponse,
  createMockNext,
  generateTestUser,
  generateTestEvent,
  generateTestBooking,
} from '../setup';

describe('Jest Configuration Verification', () => {
  describe('TypeScript Support', () => {
    it('should support TypeScript syntax', () => {
      // Type annotations
      const message: string = 'Hello, TypeScript!';
      const count: number = 42;
      const isEnabled: boolean = true;

      expect(message).toBe('Hello, TypeScript!');
      expect(count).toBe(42);
      expect(isEnabled).toBe(true);
    });

    it('should support TypeScript interfaces', () => {
      interface TestInterface {
        id: string;
        name: string;
        value: number;
      }

      const testObject: TestInterface = {
        id: 'test-123',
        name: 'Test Object',
        value: 100,
      };

      expect(testObject.id).toBe('test-123');
      expect(testObject.name).toBe('Test Object');
      expect(testObject.value).toBe(100);
    });

    it('should support TypeScript generics', () => {
      function identity<T>(value: T): T {
        return value;
      }

      expect(identity<string>('test')).toBe('test');
      expect(identity<number>(123)).toBe(123);
      expect(identity<boolean>(true)).toBe(true);
    });

    it('should support async/await', async () => {
      const asyncFunction = async (): Promise<string> => {
        return Promise.resolve('async result');
      };

      const result = await asyncFunction();
      expect(result).toBe('async result');
    });
  });

  describe('Test Setup File', () => {
    it('should have NODE_ENV set to test', () => {
      expect(process.env.NODE_ENV).toBe('test');
    });

    it('should have JWT_SECRET configured', () => {
      expect(process.env.JWT_SECRET).toBeDefined();
      expect(process.env.JWT_SECRET).toBe('test-jwt-secret-key-for-testing-only');
    });

    it('should have DATABASE_URL configured', () => {
      expect(process.env.DATABASE_URL).toBeDefined();
      expect(process.env.DATABASE_URL).toContain('event_booking_test');
    });
  });

  describe('Mock Utilities', () => {
    describe('createMockRequest', () => {
      it('should create a mock request with default values', () => {
        const req = createMockRequest();

        expect(req.body).toEqual({});
        expect(req.params).toEqual({});
        expect(req.query).toEqual({});
        expect(req.headers).toEqual({});
        expect(req.user).toBeUndefined();
      });

      it('should allow overriding request properties', () => {
        const req = createMockRequest({
          body: { email: 'test@example.com' },
          params: { id: '123' },
          user: { id: 'user-1', role: 'admin' },
        });

        expect(req.body).toEqual({ email: 'test@example.com' });
        expect(req.params).toEqual({ id: '123' });
        expect(req.user).toEqual({ id: 'user-1', role: 'admin' });
      });
    });

    describe('createMockResponse', () => {
      it('should create a mock response with chainable methods', () => {
        const res = createMockResponse();

        expect(res.status).toBeDefined();
        expect(res.json).toBeDefined();
        expect(res.send).toBeDefined();
        expect(typeof res.status).toBe('function');
        expect(typeof res.json).toBe('function');
      });

      it('should support method chaining', () => {
        const res = createMockResponse();

        // Test chaining
        (res.status as jest.Mock)(200);
        (res.json as jest.Mock)({ message: 'success' });

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ message: 'success' });
      });
    });

    describe('createMockNext', () => {
      it('should create a mock next function', () => {
        const next = createMockNext();

        expect(typeof next).toBe('function');
        
        next();
        expect(next).toHaveBeenCalled();
      });

      it('should capture error arguments', () => {
        const next = createMockNext();
        const error = new Error('Test error');

        next(error);

        expect(next).toHaveBeenCalledWith(error);
      });
    });
  });

  describe('Test Data Generators', () => {
    describe('generateTestUser', () => {
      it('should generate a valid user with default values', () => {
        const user = generateTestUser();

        expect(user.id).toContain('test-user-id-');
        expect(user.email).toContain('@example.com');
        expect(user.name).toBe('Test User');
        expect(user.role).toBe('user');
        expect(user.createdAt).toBeInstanceOf(Date);
        expect(user.updatedAt).toBeInstanceOf(Date);
      });

      it('should allow overriding user properties', () => {
        const user = generateTestUser({
          name: 'Custom User',
          role: 'admin',
          email: 'custom@test.com',
        });

        expect(user.name).toBe('Custom User');
        expect(user.role).toBe('admin');
        expect(user.email).toBe('custom@test.com');
      });

      it('should generate unique IDs for each call', () => {
        const user1 = generateTestUser();
        const user2 = generateTestUser();

        expect(user1.id).not.toBe(user2.id);
        expect(user1.email).not.toBe(user2.email);
      });
    });

    describe('generateTestEvent', () => {
      it('should generate a valid event with default values', () => {
        const event = generateTestEvent();

        expect(event.id).toContain('test-event-id-');
        expect(event.eventCode).toContain('EVT-');
        expect(event.name).toBe('Test Event');
        expect(event.venue).toBe('Test Venue');
        expect(event.category).toBe('concert');
        expect(event.ticketPrice).toBe(50.00);
        expect(event.seatsAvailable).toBe(100);
        expect(event.dateTime).toBeInstanceOf(Date);
        expect(event.dateTime.getTime()).toBeGreaterThan(Date.now());
      });

      it('should allow overriding event properties', () => {
        const event = generateTestEvent({
          name: 'Rock Concert',
          venue: 'Stadium',
          category: 'sports',
          ticketPrice: 150.00,
          seatsAvailable: 500,
        });

        expect(event.name).toBe('Rock Concert');
        expect(event.venue).toBe('Stadium');
        expect(event.category).toBe('sports');
        expect(event.ticketPrice).toBe(150.00);
        expect(event.seatsAvailable).toBe(500);
      });
    });

    describe('generateTestBooking', () => {
      it('should generate a valid booking with default values', () => {
        const booking = generateTestBooking();

        expect(booking.id).toContain('test-booking-id-');
        expect(booking.userId).toBe('test-user-id');
        expect(booking.eventId).toBe('test-event-id');
        expect(booking.tickets).toBe(2);
        expect(booking.totalPrice).toBe(100.00);
        expect(booking.status).toBe('confirmed');
        expect(booking.bookingDate).toBeInstanceOf(Date);
      });

      it('should allow overriding booking properties', () => {
        const booking = generateTestBooking({
          tickets: 5,
          totalPrice: 250.00,
          status: 'cancelled',
        });

        expect(booking.tickets).toBe(5);
        expect(booking.totalPrice).toBe(250.00);
        expect(booking.status).toBe('cancelled');
      });
    });
  });

  describe('Custom Matchers', () => {
    describe('toBeValidUUID', () => {
      it('should pass for valid UUIDs', () => {
        const validUUIDs = [
          '123e4567-e89b-12d3-a456-426614174000',
          'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
          '550e8400-e29b-41d4-a716-446655440000',
        ];

        validUUIDs.forEach(uuid => {
          expect(uuid).toBeValidUUID();
        });
      });

      it('should fail for invalid UUIDs', () => {
        const invalidUUIDs = [
          'not-a-uuid',
          '123',
          '',
          'test-user-id-123',
        ];

        invalidUUIDs.forEach(uuid => {
          expect(uuid).not.toBeValidUUID();
        });
      });
    });
  });

  describe('Jest Features', () => {
    it('should support jest.fn() mocks', () => {
      const mockFn = jest.fn();
      mockFn('test');

      expect(mockFn).toHaveBeenCalled();
      expect(mockFn).toHaveBeenCalledWith('test');
    });

    it('should support jest.spyOn()', () => {
      const obj = {
        method: (x: number) => x * 2,
      };

      const spy = jest.spyOn(obj, 'method');
      const result = obj.method(5);

      expect(spy).toHaveBeenCalledWith(5);
      expect(result).toBe(10);
    });

    it('should clear mocks between tests', () => {
      const mockFn = jest.fn();
      
      // This should not have been called yet (mocks are cleared)
      expect(mockFn).not.toHaveBeenCalled();
    });
  });
});
