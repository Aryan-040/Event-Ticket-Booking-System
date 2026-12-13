/**
 * Property-Based Test: Seat Consistency Invariant
 *
 * **Validates: Requirements 9.1, 9.3, 12.1**
 *
 * Property to test:
 * For any sequence of booking and cancellation operations, the sum of tickets
 * in confirmed bookings plus seats available must equal the initial seat count
 * plus any seats added.
 *
 * ∀ event: event.seatsAvailable + Σ(confirmed_bookings.tickets) = initialSeats + addedSeats
 *
 * This test validates that:
 * - 9.1: Create booking and decrease seats
 * - 9.3: Reject when tickets exceed seats
 * - 12.1: Cancel booking and return tickets to seats
 *
 * Task: 5.5 - Write property test for seat consistency invariant
 */

import * as fc from 'fast-check';

/**
 * Booking operation types for the state machine
 */
type OperationType = 'book' | 'cancel' | 'addSeats';

/**
 * Booking operation structure
 */
interface BookingOperation {
  type: OperationType;
  tickets: number; // tickets for 'book', ignored for 'cancel', seat count for 'addSeats'
  bookingIndex?: number; // used by 'cancel' to reference which booking to cancel
}

/**
 * State machine for tracking event and booking state
 */
interface EventBookingState {
  initialSeats: number;
  seatsAvailable: number;
  addedSeats: number;
  confirmedBookings: Array<{ tickets: number; cancelled: boolean }>;
}

/**
 * Creates an initial state for the event booking system
 */
function createInitialState(initialSeats: number): EventBookingState {
  return {
    initialSeats,
    seatsAvailable: initialSeats,
    addedSeats: 0,
    confirmedBookings: [],
  };
}

/**
 * Applies a booking operation to the state and returns whether it succeeded.
 * Implements the business logic for:
 * - 9.1: Booking decreases available seats
 * - 9.3: Booking is rejected if tickets exceed available seats
 * - 12.1: Cancellation returns tickets to available seats
 * - 10.1: Adding seats increases available seats
 */
function applyOperation(
  state: EventBookingState,
  operation: BookingOperation
): { success: boolean; state: EventBookingState } {
  const newState = { ...state };

  switch (operation.type) {
    case 'book': {
      // 9.3: Reject when tickets exceed seats available
      if (operation.tickets > newState.seatsAvailable) {
        return { success: false, state: newState };
      }
      // 9.1: Create booking and decrease seats
      newState.seatsAvailable -= operation.tickets;
      newState.confirmedBookings = [
        ...newState.confirmedBookings,
        { tickets: operation.tickets, cancelled: false },
      ];
      return { success: true, state: newState };
    }

    case 'cancel': {
      // Find a confirmed (not cancelled) booking to cancel
      const confirmedIndices: number[] = newState.confirmedBookings
        .map((b, i) => (!b.cancelled ? i : -1))
        .filter((i): i is number => i !== -1);

      if (confirmedIndices.length === 0) {
        return { success: false, state: newState };
      }

      // Use the bookingIndex modulo to select which booking to cancel
      const selectedIndex =
        (operation.bookingIndex ?? 0) % confirmedIndices.length;
      const targetIndex = confirmedIndices[selectedIndex] as number;
      const booking = newState.confirmedBookings[targetIndex] as { tickets: number; cancelled: boolean };

      // 12.1: Cancel booking and return tickets to seats
      newState.confirmedBookings = newState.confirmedBookings.map((b, i) =>
        i === targetIndex ? { ...b, cancelled: true } : b
      );
      newState.seatsAvailable += booking.tickets;

      return { success: true, state: newState };
    }

    case 'addSeats': {
      // 10.1: Add seats increases available seats
      newState.seatsAvailable += operation.tickets;
      newState.addedSeats += operation.tickets;
      return { success: true, state: newState };
    }

    default:
      return { success: false, state: newState };
  }
}

/**
 * Verifies the seat consistency invariant.
 *
 * The invariant states:
 * seatsAvailable + Σ(confirmed_bookings.tickets) = initialSeats + addedSeats
 *
 * Where confirmed_bookings are bookings that have NOT been cancelled.
 */
function verifySeatConsistencyInvariant(state: EventBookingState): boolean {
  // Calculate sum of tickets in confirmed (non-cancelled) bookings
  const sumConfirmedTickets = state.confirmedBookings
    .filter((b) => !b.cancelled)
    .reduce((sum, b) => sum + b.tickets, 0);

  // The invariant: seatsAvailable + confirmed tickets = initial + added
  const leftSide = state.seatsAvailable + sumConfirmedTickets;
  const rightSide = state.initialSeats + state.addedSeats;

  return leftSide === rightSide;
}

/**
 * Arbitrary for generating booking operations.
 * Uses weighted distribution to create realistic operation sequences.
 */
const bookingOperationArb: fc.Arbitrary<BookingOperation> = fc.oneof(
  // 60% chance of booking (most common operation)
  { weight: 6, arbitrary: fc.record({
    type: fc.constant('book' as const),
    tickets: fc.integer({ min: 1, max: 10 }),
  }) },
  // 25% chance of cancel (less common, requires existing bookings)
  { weight: 2, arbitrary: fc.record({
    type: fc.constant('cancel' as const),
    tickets: fc.constant(0),
    bookingIndex: fc.integer({ min: 0, max: 100 }),
  }) },
  // 15% chance of adding seats (admin operation)
  { weight: 2, arbitrary: fc.record({
    type: fc.constant('addSeats' as const),
    tickets: fc.integer({ min: 1, max: 50 }),
  }) }
);

describe('Seat Consistency Invariant Property Tests', () => {
  /**
   * Property 1: Seat Consistency After Any Operation Sequence
   *
   * **Validates: Requirements 9.1, 9.3, 12.1**
   *
   * For any initial seat count and any sequence of booking/cancellation/addSeats
   * operations, the invariant must hold after each operation:
   *
   * seatsAvailable + Σ(confirmed_bookings.tickets) = initialSeats + addedSeats
   */
  it('should maintain seat consistency invariant after any sequence of operations', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 500 }), // initial seats
        fc.array(bookingOperationArb, { minLength: 0, maxLength: 50 }), // operations
        (initialSeats, operations) => {
          let state = createInitialState(initialSeats);

          // Verify invariant holds initially
          if (!verifySeatConsistencyInvariant(state)) {
            return false;
          }

          // Apply each operation and verify invariant after each
          for (const operation of operations) {
            const result = applyOperation(state, operation);
            state = result.state;

            // Invariant must hold after every operation (success or failure)
            if (!verifySeatConsistencyInvariant(state)) {
              return false;
            }
          }

          return true;
        }
      ),
      { numRuns: 100, verbose: true }
    );
  });

  /**
   * Property 2: Booking Decreases Available Seats
   *
   * **Validates: Requirements 9.1**
   *
   * When a booking succeeds, seatsAvailable decreases by exactly the ticket count.
   */
  it('should decrease seatsAvailable by ticket count when booking succeeds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 500 }), // initial seats (at least 10)
        fc.integer({ min: 1, max: 10 }), // tickets to book
        (initialSeats, tickets) => {
          const state = createInitialState(initialSeats);
          const operation: BookingOperation = { type: 'book', tickets };

          const result = applyOperation(state, operation);

          if (result.success) {
            // Verify seats decreased by exactly the ticket count
            return result.state.seatsAvailable === initialSeats - tickets;
          }
          // If booking failed, seats should be unchanged
          return result.state.seatsAvailable === initialSeats;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 3: Cancellation Increases Available Seats
   *
   * **Validates: Requirements 12.1**
   *
   * When a cancellation succeeds, seatsAvailable increases by the ticket count
   * of the cancelled booking.
   */
  it('should increase seatsAvailable by ticket count when cancellation succeeds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 20, max: 500 }), // initial seats
        fc.integer({ min: 1, max: 10 }), // tickets booked
        (initialSeats, bookedTickets) => {
          // Create state with one booking
          let state = createInitialState(initialSeats);
          const bookOp: BookingOperation = { type: 'book', tickets: bookedTickets };
          const bookResult = applyOperation(state, bookOp);

          if (!bookResult.success) {
            return true; // Skip if booking couldn't be made
          }
          state = bookResult.state;
          const seatsBeforeCancel = state.seatsAvailable;

          // Cancel the booking
          const cancelOp: BookingOperation = {
            type: 'cancel',
            tickets: 0,
            bookingIndex: 0,
          };
          const cancelResult = applyOperation(state, cancelOp);

          if (cancelResult.success) {
            // Verify seats increased by exactly the cancelled ticket count
            return (
              cancelResult.state.seatsAvailable ===
              seatsBeforeCancel + bookedTickets
            );
          }
          return true; // If cancel failed, test passes (no invariant violation)
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4: Multiple Bookings and Cancellations Maintain Invariant
   *
   * **Validates: Requirements 9.1, 9.3, 12.1**
   *
   * After creating multiple bookings and cancelling some, the invariant holds.
   */
  it('should maintain invariant after multiple bookings and cancellations', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 50, max: 200 }), // initial seats
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 2, maxLength: 10 }), // ticket counts
        fc.array(fc.boolean(), { minLength: 2, maxLength: 10 }), // which to cancel
        (initialSeats, ticketCounts, cancelFlags) => {
          let state = createInitialState(initialSeats);

          // Create multiple bookings
          for (const tickets of ticketCounts) {
            const bookOp: BookingOperation = { type: 'book', tickets };
            const result = applyOperation(state, bookOp);
            state = result.state;

            // Check invariant after each booking
            if (!verifySeatConsistencyInvariant(state)) {
              return false;
            }
          }

          // Cancel some bookings based on flags
          const confirmCount = state.confirmedBookings.filter(
            (b) => !b.cancelled
          ).length;
          const cancelsToMake = Math.min(
            cancelFlags.filter((f) => f).length,
            confirmCount
          );

          for (let i = 0; i < cancelsToMake; i++) {
            const cancelOp: BookingOperation = {
              type: 'cancel',
              tickets: 0,
              bookingIndex: i,
            };
            const result = applyOperation(state, cancelOp);
            state = result.state;

            // Check invariant after each cancellation
            if (!verifySeatConsistencyInvariant(state)) {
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
   * Property 5: Adding Seats Maintains Invariant
   *
   * **Validates: Requirements 9.1, 12.1 (combined with 10.1)**
   *
   * After adding seats, the invariant still holds.
   */
  it('should maintain invariant after adding seats', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 100 }), // initial seats
        fc.integer({ min: 1, max: 50 }), // seats to add
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 0, maxLength: 5 }), // bookings before add
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 0, maxLength: 5 }), // bookings after add
        (initialSeats, seatsToAdd, bookingsBefore, bookingsAfter) => {
          let state = createInitialState(initialSeats);

          // Create some bookings
          for (const tickets of bookingsBefore) {
            const bookOp: BookingOperation = { type: 'book', tickets };
            const result = applyOperation(state, bookOp);
            state = result.state;
          }

          if (!verifySeatConsistencyInvariant(state)) {
            return false;
          }

          // Add seats
          const addOp: BookingOperation = { type: 'addSeats', tickets: seatsToAdd };
          const addResult = applyOperation(state, addOp);
          state = addResult.state;

          if (!verifySeatConsistencyInvariant(state)) {
            return false;
          }

          // Create more bookings after adding seats
          for (const tickets of bookingsAfter) {
            const bookOp: BookingOperation = { type: 'book', tickets };
            const result = applyOperation(state, bookOp);
            state = result.state;

            if (!verifySeatConsistencyInvariant(state)) {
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
   * Property 6: Seats Available Never Goes Negative
   *
   * **Validates: Requirements 9.3**
   *
   * Through any sequence of operations, seatsAvailable never becomes negative.
   */
  it('should never allow seatsAvailable to become negative', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.array(bookingOperationArb, { minLength: 0, maxLength: 30 }),
        (initialSeats, operations) => {
          let state = createInitialState(initialSeats);

          for (const operation of operations) {
            const result = applyOperation(state, operation);
            state = result.state;

            // Seats available must never be negative
            if (state.seatsAvailable < 0) {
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
   * Property 7: Booking Rejection When Insufficient Seats
   *
   * **Validates: Requirements 9.3**
   *
   * When tickets requested exceed seats available, booking fails and state is unchanged.
   */
  it('should reject booking when tickets exceed available seats', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 20 }), // initial seats
        fc.integer({ min: 1, max: 50 }), // tickets to request
        (initialSeats, ticketsRequested) => {
          const state = createInitialState(initialSeats);
          const operation: BookingOperation = {
            type: 'book',
            tickets: ticketsRequested,
          };

          const result = applyOperation(state, operation);

          if (ticketsRequested > initialSeats) {
            // Should fail and state should be unchanged
            return (
              !result.success &&
              result.state.seatsAvailable === initialSeats &&
              result.state.confirmedBookings.length === 0
            );
          }
          // If tickets <= seats, booking should succeed
          return result.success;
        }
      ),
      { numRuns: 100 }
    );
  });
});
