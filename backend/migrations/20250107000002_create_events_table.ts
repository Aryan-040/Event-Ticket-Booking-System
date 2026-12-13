import { PoolClient } from 'pg';

/**
 * Migration: Create Events Table
 * Created: 2025-01-07
 * 
 * Creates the events table for storing event listings with category-based classification.
 * Events can be of type: concert, conference, sports, or theatre.
 * 
 * Validates Requirements:
 * - 4.1: Event creation with event code, name, venue, category, date/time, ticket price, seats available
 * - 4.5: Event category validation (concert, conference, sports, theatre)
 * - 4.6: Ticket price must be positive
 * - 4.7: Seats available must be a positive whole number
 */
export const name = 'create_events_table';

/**
 * Apply the migration
 */
export async function up(client: PoolClient): Promise<void> {
  // Create the event_category enum type for event classification
  await client.query(`
    CREATE TYPE event_category AS ENUM ('concert', 'conference', 'sports', 'theatre')
  `);

  // Create the events table
  await client.query(`
    CREATE TABLE events (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      event_code VARCHAR(50) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      venue VARCHAR(255) NOT NULL,
      category event_category NOT NULL,
      date_time TIMESTAMP WITH TIME ZONE NOT NULL,
      ticket_price DECIMAL(10, 2) NOT NULL CHECK (ticket_price > 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index on event_code for faster lookups by unique event code
  await client.query(`
    CREATE INDEX idx_events_event_code ON events(event_code)
  `);

  // Create index on date_time for filtering/sorting upcoming events
  await client.query(`
    CREATE INDEX idx_events_date_time ON events(date_time)
  `);

  // Create index on category for filtering events by category
  await client.query(`
    CREATE INDEX idx_events_category ON events(category)
  `);
}

/**
 * Rollback the migration
 */
export async function down(client: PoolClient): Promise<void> {
  // Drop indexes first
  await client.query('DROP INDEX IF EXISTS idx_events_category');
  await client.query('DROP INDEX IF EXISTS idx_events_date_time');
  await client.query('DROP INDEX IF EXISTS idx_events_event_code');
  
  // Drop events table
  await client.query('DROP TABLE IF EXISTS events');
  
  // Drop the event_category enum type
  await client.query('DROP TYPE IF EXISTS event_category');
}
