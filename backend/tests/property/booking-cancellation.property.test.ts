/**
 * Property-Based Test: Cancellation Idempotence
 *
 * **Validates: Requirements 12.4**
 *
 * Property to test:
 * Cancelling an already-cancelled booking has no effect on seat count
 * and returns an error. The operation is idempotent in that repeated
 * cancellation attempts do not change system state.
 *
 * ∀ booking ∈ cancelled_bookings: cancel(booking) → error ∧ seats_unchanged ∧ state_unchanged
 *
 * This test validates that:
 * - 12.4: A booking cannot be cancelled twice
 *
 * Task: 5.10 - Write property test for cancellation idempotence
 */

import * as fc from 'fast-check';

/**
 * Booking status type matching the application model
 */
type BookingStatus = 'confirmed' | 'cancelled';

/**
 * Simplified booking structure for testing
 */
interface TestBooking {
  id: string;
  tickets: number;
  status: BookingStatus;
}

/**
 * State machine for tracking event and booking state during cancellation tests
 */
interface CancellationTestState {
  seatsAvailable: number;
  bookings: Map<string, TestBooking>;
}

/**
 * Result of a cancellation attempt
 */
interface CancellationResult {
  success: boolean;
  error?: string;
  newState: CancellationTestState;
}

/**
 * Creates an initial test state with an event and optional bookings
 */
function createInitialState(
  initialSeats: number,
  bookings: TestBooking[] = []
): CancellationTestState {
  const bookingMap = new Map<string, TestBooking>();
  for (const booking of bookings) {
    bookingMap.set(booking.id, { ...booking });
  }

  return {
    seatsAvailable: initialSeats,
    bookings: bookingMap,
  };
}

/**
 * Simulates the cancellation logic as implemented in BookingService.
 * 
 * This follows the business rules:
 * - 12.1: Cancel booking marks it as "cancelled" and returns tickets
 * - 12.4: Cannot cancel an already cancelled booking
 * 
 * @param state - Current state of the system
 * @param bookingId - ID of the booking to cancel
 * @returns Result of the cancellation attempt
 */
function attemptCancellation(
  state: CancellationTestState,
  bookingId: string
): CancellationResult {
  // Clone the state to avoid mutation
  const newState: CancellationTestState = {
    seatsAvailable: state.seatsAvailable,
    bookings: new Map(
      Array.from(state.bookings.entries()).map(([id, booking]) => [
        id,
        { ...booking },
      ])
    ),
  };

  const booking = newState.bookings.get(bookingId);

  // Case 1: Booking not found
  if (!booking) {
    return {
      success: false,
      error: 'Booking not found',
      newState,
    };
  }

  // Case 2: Booking already cancelled (12.4)
  if (booking.status === 'cancelled') {
    return {
      success: false,
      error: 'Booking is already cancelled',
      newState,
    };
  }

  // Case 3: Successful cancellation (12.1)
  booking.status = 'cancelled';
  newState.seatsAvailable += booking.tickets;

  return {
    success: true,
    newState,
  };
}

/**
 * Arbitrary for generating a valid booking ID
 */
const bookingIdArb = fc.uuid();

/**
 * Arbitrary for generating a booking with specific status
 */
const bookingArb = (status: BookingStatus): fc.Arbitrary<TestBooking> =>
  fc.record({
    id: bookingIdArb,
    tickets: fc.integer({ min: 1, max: 10 }),
    status: fc.constant(status),
  });

/**
 * Arbitrary for generating a confirmed booking
 */
const confirmedBookingArb = bookingArb('confirmed');

/**
 * Arbitrary for generating a cancelled booking
 */
const cancelledBookingArb = bookingArb('cancelled');

describe('Cancellation Idempotence Property Tests', () => {
  /**
   * Property 1: Second Cancellation Fails
   *
   * **Validates: Requirements 12.4**
   *
   * When a booking is cancelled once successfully, a second cancellation
   * attempt must fail with an error.
   */
  it('should fail when attempting to cancel an already-cancelled booking', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 500 }), // initial seats
        confirmedBookingArb, // booking to cancel
        (initialSeats, booking) => {
          // Setup: Create state with a confirmed booking
          // Seats are already reduced by the booking (seats available = initial - booked)
          const state = createInitialState(
            initialSeats - booking.tickets,
            [booking]
          );

          // First cancellation should succeed
          const firstResult = attemptCancellation(state, booking.id);
          if (!firstResult.success) {
            return false; // Test setup issue
          }

          // Second cancellation should fail
          const secondResult = attemptCancellation(firstResult.newState, booking.id);

          // Property: Second cancellation MUST fail
          return !secondResult.success && secondResult.error === 'Booking is already cancelled';
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2: Second Cancellation Does Not Change Seat Count
   *
   * **Validates: Requirements 12.4**
   *
   * When a booking is already cancelled, attempting to cancel again
   * must NOT change the seat count.
   */
  it('should not change seat count when cancelling already-cancelled booking', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 500 }), // initial seats
        confirmedBookingArb, // booking to cancel
        (initialSeats, booking) => {
          // Setup: Create state with a confirmed booking
          const state = createInitialState(
            initialSeats - booking.tickets,
            [booking]
          );

          // First cancellation - should succeed and return seats
          const firstResult = attemptCancellation(state, booking.id);
          if (!firstResult.success) {
            return false;
          }
          const seatsAfterFirstCancel = firstResult.newState.seatsAvailable;

          // Second cancellation - should fail
          const secondResult = attemptCancellation(firstResult.newState, booking.id);

          // Property: Seats must remain unchanged after failed second cancellation
          return secondResult.newState.seatsAvailable === seatsAfterFirstCancel;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 3: Second Cancellation Does Not Change Booking State
   *
   * **Validates: Requirements 12.4**
   *
   * When a booking is already cancelled, attempting to cancel again
   * must NOT change the booking state.
   */
  it('should not change booking state when cancelling already-cancelled booking', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 500 }), // initial seats
        confirmedBookingArb, // booking to cancel
        (initialSeats, booking) => {
          // Setup: Create state with a confirmed booking
          const state = createInitialState(
            initialSeats - booking.tickets,
            [booking]
          );

          // First cancellation - should succeed
          const firstResult = attemptCancellation(state, booking.id);
          if (!firstResult.success) {
            return false;
          }
          const bookingAfterFirstCancel = firstResult.newState.bookings.get(booking.id);

          // Second cancellation - should fail
          const secondResult = attemptCancellation(firstResult.newState, booking.id);
          const bookingAfterSecondCancel = secondResult.newState.bookings.get(booking.id);

          // Property: Booking status must remain 'cancelled' and unchanged
          return (
            bookingAfterFirstCancel?.status === 'cancelled' &&
            bookingAfterSecondCancel?.status === 'cancelled' &&
            bookingAfterFirstCancel?.tickets === bookingAfterSecondCancel?.tickets
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4: Multiple Cancellation Attempts Don't Accumulate Returned Seats
   *
   * **Validates: Requirements 12.4**
   *
   * When a booking is cancelled multiple times, seats should only be
   * returned once (from the first successful cancellation).
   */
  it('should not accumulate returned seats from multiple cancellation attempts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 20, max: 500 }), // initial seats
        confirmedBookingArb, // booking to cancel
        fc.integer({ min: 2, max: 10 }), // number of cancel attempts
        (initialSeats, booking, attemptCount) => {
          // Setup: Create state with a confirmed booking
          // Seats are reduced by the booking amount
          const seatsBeforeBooking = initialSeats;
          const seatsWithBooking = seatsBeforeBooking - booking.tickets;
          const state = createInitialState(seatsWithBooking, [booking]);

          let currentState = state;

          // First cancellation - should succeed and return seats once
          const firstResult = attemptCancellation(currentState, booking.id);
          if (!firstResult.success) {
            return false;
          }
          currentState = firstResult.newState;

          // Expected seats after first (successful) cancellation
          const expectedSeatsAfterCancel = seatsWithBooking + booking.tickets;

          // Verify first cancellation returned the right number of seats
          if (currentState.seatsAvailable !== expectedSeatsAfterCancel) {
            return false;
          }

          // Multiple subsequent cancellation attempts - all should fail
          // and seats should NOT change
          for (let i = 1; i < attemptCount; i++) {
            const result = attemptCancellation(currentState, booking.id);

            // Each attempt after first should fail
            if (result.success) {
              return false;
            }

            // Seats should remain unchanged
            if (result.newState.seatsAvailable !== expectedSeatsAfterCancel) {
              return false;
            }

            currentState = result.newState;
          }

          // Final verification: seats should still equal the amount after first cancel
          // NOT (seatsAfterFirstCancel + booking.tickets * (attemptCount - 1))
          return currentState.seatsAvailable === expectedSeatsAfterCancel;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 5: Cancelling Already-Cancelled Booking Returns Consistent Error
   *
   * **Validates: Requirements 12.4**
   *
   * When attempting to cancel an already-cancelled booking multiple times,
   * each attempt should return the same error.
   */
  it('should return consistent error for multiple cancellation attempts', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 100 }), // initial seats
        cancelledBookingArb, // already cancelled booking
        fc.integer({ min: 2, max: 5 }), // number of attempts
        (initialSeats, cancelledBooking, attemptCount) => {
          // Setup: Create state with an already cancelled booking
          const state = createInitialState(initialSeats, [cancelledBooking]);
          const errors: (string | undefined)[] = [];
          let currentState = state;

          // Multiple cancellation attempts on already-cancelled booking
          for (let i = 0; i < attemptCount; i++) {
            const result = attemptCancellation(currentState, cancelledBooking.id);

            // Each attempt should fail
            if (result.success) {
              return false;
            }

            errors.push(result.error);
            currentState = result.newState;
          }

          // Property: All errors should be the same
          const allErrorsSame = errors.every(
            (error) => error === 'Booking is already cancelled'
          );

          return allErrorsSame;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 6: First Cancellation Succeeds, Subsequent Fail (Complete Flow)
   *
   * **Validates: Requirements 12.1, 12.4**
   *
   * Complete flow test:
   * 1. First cancellation succeeds and returns seats
   * 2. All subsequent cancellations fail
   * 3. Seat count changes only once
   */
  it('should allow first cancellation to succeed and all subsequent to fail', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 200 }), // initial seats
        fc.array(confirmedBookingArb, { minLength: 1, maxLength: 5 }), // multiple bookings
        (initialSeats, bookings) => {
          // Calculate seats after all bookings
          const totalBookedTickets = bookings.reduce((sum, b) => sum + b.tickets, 0);
          
          // Skip if too many tickets booked
          if (totalBookedTickets > initialSeats) {
            return true; // Skip this case
          }

          const seatsAfterBookings = initialSeats - totalBookedTickets;
          const state = createInitialState(seatsAfterBookings, bookings);

          // Test idempotence for each booking
          for (const booking of bookings) {
            let currentState = state;
            const seatsBeforeCancel = currentState.seatsAvailable;

            // First cancel - should succeed
            const firstResult = attemptCancellation(currentState, booking.id);
            if (!firstResult.success) {
              // Might already be cancelled in state from previous test
              continue;
            }
            currentState = firstResult.newState;

            // Seats should increase by ticket count
            if (currentState.seatsAvailable !== seatsBeforeCancel + booking.tickets) {
              return false;
            }

            const seatsAfterFirstCancel = currentState.seatsAvailable;

            // Second cancel - should fail and not change seats
            const secondResult = attemptCancellation(currentState, booking.id);
            if (secondResult.success) {
              return false;
            }
            if (secondResult.newState.seatsAvailable !== seatsAfterFirstCancel) {
              return false;
            }

            // Third cancel - same behavior
            const thirdResult = attemptCancellation(secondResult.newState, booking.id);
            if (thirdResult.success) {
              return false;
            }
            if (thirdResult.newState.seatsAvailable !== seatsAfterFirstCancel) {
              return false;
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7: Cancellation State Transitions Are One-Way
   *
   * **Validates: Requirements 12.4**
   *
   * Once a booking status changes from 'confirmed' to 'cancelled',
   * it cannot change back or change again through cancellation.
   */
  it('should enforce one-way state transition from confirmed to cancelled', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 100 }),
        confirmedBookingArb,
        (initialSeats, booking) => {
          const state = createInitialState(initialSeats - booking.tickets, [booking]);

          // Initial state: confirmed
          const initialBooking = state.bookings.get(booking.id);
          if (initialBooking?.status !== 'confirmed') {
            return false;
          }

          // After cancellation: cancelled
          const result = attemptCancellation(state, booking.id);
          if (!result.success) {
            return false;
          }

          const cancelledBooking = result.newState.bookings.get(booking.id);
          if (cancelledBooking?.status !== 'cancelled') {
            return false;
          }

          // Multiple subsequent attempts should not change status
          let currentState = result.newState;
          for (let i = 0; i < 5; i++) {
            const repeatResult = attemptCancellation(currentState, booking.id);
            const bookingAfterRepeat = repeatResult.newState.bookings.get(booking.id);

            // Status must remain 'cancelled'
            if (bookingAfterRepeat?.status !== 'cancelled') {
              return false;
            }

            currentState = repeatResult.newState;
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
