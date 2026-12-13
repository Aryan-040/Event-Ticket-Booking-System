/**
 * User Repository
 * 
 * This repository handles all database operations for user data.
 * It follows the Repository Pattern to decouple business logic from data access.
 * 
 * Requirements covered:
 * - 1.1: Create new user account
 * - 1.2: Reject duplicate email registration
 * - 3.3: Bootstrap admin registration (countAdmins support)
 */

import { query } from '../config/database';
import {
  User,
  UserWithPassword,
  CreateUserData,
  UserRow,
  mapUserRowToUser,
  mapUserRowToUserWithPassword,
} from '../models';

/**
 * UserRepository handles database operations for users.
 * 
 * Methods:
 * - create(data: CreateUserData): Promise<User> - Creates a new user
 * - findByEmail(email: string): Promise<UserWithPassword | null> - Find user by email (includes password for auth)
 * - findById(id: string): Promise<User | null> - Find user by ID (excludes password)
 * - countAdmins(): Promise<number> - Count admin users (for bootstrap check)
 */
export class UserRepository {
  /**
   * Creates a new user in the database.
   * 
   * @param data - The user data to create (email, passwordHash, name, role)
   * @returns Promise<User> - The created user with generated ID (excludes passwordHash)
   * @throws Error if email already exists (duplicate key violation)
   */
  async create(data: CreateUserData): Promise<User> {
    const { email, passwordHash, name, role = 'user' } = data;

    const sql = `
      INSERT INTO users (email, password_hash, name, role)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await query<UserRow>(sql, [email, passwordHash, name, role]);
    const row = result.rows[0];
    
    if (!row) {
      throw new Error('Failed to create user: no row returned');
    }
    
    // Map the database row to a User object (without passwordHash)
    return mapUserRowToUser(row);
  }

  /**
   * Finds a user by their email address.
   * Returns UserWithPassword to allow password verification during authentication.
   * Uses case-insensitive email lookup.
   * 
   * @param email - The email to search for
   * @returns Promise<UserWithPassword | null> - The user with password hash, or null if not found
   */
  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const sql = `
      SELECT *
      FROM users
      WHERE LOWER(email) = LOWER($1)
    `;

    const result = await query<UserRow>(sql, [email]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to a UserWithPassword object (includes passwordHash)
    return mapUserRowToUserWithPassword(row);
  }

  /**
   * Finds a user by their ID.
   * Returns User without password hash for security.
   * 
   * @param id - The user ID to search for
   * @returns Promise<User | null> - The user without password, or null if not found
   */
  async findById(id: string): Promise<User | null> {
    const sql = `
      SELECT *
      FROM users
      WHERE id = $1
    `;

    const result = await query<UserRow>(sql, [id]);
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    // Map the database row to a User object (without passwordHash)
    return mapUserRowToUser(row);
  }

  /**
   * Counts the number of admin users in the system.
   * Used to determine if bootstrap admin registration is allowed.
   * 
   * @returns Promise<number> - The count of admin users
   */
  async countAdmins(): Promise<number> {
    const sql = `
      SELECT COUNT(*) as count
      FROM users
      WHERE role = $1
    `;

    const result = await query<{ count: string }>(sql, ['admin']);
    const row = result.rows[0];
    
    // PostgreSQL COUNT returns a string, convert to number
    return parseInt(row?.count ?? '0', 10);
  }
}

// Export singleton instance for convenience
export const userRepository = new UserRepository();
