import { PoolClient } from 'pg';

/**
 * Migration: Create Users Table
 * Created: 2025-01-07
 * 
 * Creates the users table with role-based access control.
 * Users can be either 'user' (regular) or 'admin' (elevated privileges).
 * 
 * Validates Requirements:
 * - 1.1: User registration with email, password, name
 * - 2.1: User login with JWT token
 * - 3.1: Admin user accounts with elevated privileges
 */
export const name = 'create_users_table';

/**
 * Apply the migration
 */
export async function up(client: PoolClient): Promise<void> {
  // Create the user_role enum type for role-based access control
  await client.query(`
    CREATE TYPE user_role AS ENUM ('user', 'admin')
  `);

  // Create the users table
  await client.query(`
    CREATE TABLE users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      role user_role NOT NULL DEFAULT 'user',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create index on email for faster lookups during authentication
  await client.query(`
    CREATE INDEX idx_users_email ON users(email)
  `);
}

/**
 * Rollback the migration
 */
export async function down(client: PoolClient): Promise<void> {
  // Drop index first
  await client.query('DROP INDEX IF EXISTS idx_users_email');
  
  // Drop users table
  await client.query('DROP TABLE IF EXISTS users');
  
  // Drop the user_role enum type
  await client.query('DROP TYPE IF EXISTS user_role');
}
