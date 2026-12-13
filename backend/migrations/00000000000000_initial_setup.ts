import { PoolClient } from 'pg';

/**
 * Migration: Initial Setup
 * Created: Initial migration template
 * 
 * This is a template migration file. It enables the uuid-ossp extension
 * which is commonly needed for UUID generation in PostgreSQL.
 * 
 * Actual table schemas (users, events, bookings) will be created in Task 2.x
 */
export const name = 'initial_setup';

/**
 * Apply the migration
 */
export async function up(client: PoolClient): Promise<void> {
  // Enable UUID extension for generating UUIDs
  await client.query(`
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
  `);

  // Enable pgcrypto for gen_random_uuid() (alternative to uuid-ossp)
  await client.query(`
    CREATE EXTENSION IF NOT EXISTS "pgcrypto"
  `);
}

/**
 * Rollback the migration
 */
export async function down(client: PoolClient): Promise<void> {
  // Note: We typically don't drop extensions in rollback
  // as they might be used by other parts of the database
  // This is a no-op for safety
  console.log('Rollback: Extensions are not dropped for safety reasons');
}
