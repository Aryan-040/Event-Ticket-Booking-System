import { PoolClient } from 'pg';

/**
 * Migration: Create Bookings Table
 * Created: 2025-01-07
 * 
 * Creates the bookings table for storing user ticket reservations.
 * Bookings track the relationship between users and events, including
 * ticket count, pricing, and booking status.
 * 
 * Validates Requirements:
 * - 9.6: Store booking with booking ID, user ID, event ID, number of tickets,
 *        total price, booking date/time, and status
 */
export const name = 'create_bookings_table';

/**
 * Apply the migration
 */
export async function up(client: PoolClient): Promise<void> {
  // Create the booking_status enum type for booking state management
  await client.query(`
    CREATE TYPE booking_status AS ENUM ('confirmed', 'cancelled')
  `);

  // Create the bookings table with foreign key relationships
  await client.query(`
    CREATE TABLE bookings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      total_price DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0),
      status booking_status NOT NULL DEFAULT 'confirmed',
      booking_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index on user_id for faster lookups when fetching user's bookings
  await client.query(`
    CREATE INDEX idx_bookings_user_id ON bookings(user_id)
  `);

  // Create index on event_id for faster lookups when checking event bookings
  await client.query(`
    CREATE INDEX idx_bookings_event_id ON bookings(event_id)
  `);

  // Create index on status for filtering bookings by status
  await client.query(`
    CREATE INDEX idx_bookings_status ON bookings(status)
  `);
}

/**
 * Rollback the migration
 */
export async function down(client: PoolClient): Promise<void> {
  // Drop indexes first
  await client.query('DROP INDEX IF EXISTS idx_bookings_status');
  await client.query('DROP INDEX IF EXISTS idx_bookings_event_id');
  await client.query('DROP INDEX IF EXISTS idx_bookings_user_id');
  
  // Drop bookings table
  await client.query('DROP TABLE IF EXISTS bookings');
  
  // Drop the booking_status enum type
  await client.query('DROP TYPE IF EXISTS booking_status');
}
