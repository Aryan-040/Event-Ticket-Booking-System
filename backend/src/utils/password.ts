/**
 * Password Hashing Utility
 * 
 * This utility provides secure password hashing and verification using bcrypt.
 * 
 * Requirements: 1.5 - The System SHALL store user passwords using secure hashing 
 * (bcrypt) and never store or return plain-text passwords.
 */

import bcrypt from 'bcrypt';

/**
 * Default number of salt rounds for bcrypt hashing.
 * Higher values increase security but also computation time.
 * 10 is a good balance between security and performance.
 */
const SALT_ROUNDS = 10;

/**
 * Hashes a plain-text password using bcrypt
 * 
 * @param password - The plain-text password to hash
 * @returns Promise<string> - The bcrypt hashed password
 * @throws Error if hashing fails
 */
export async function hashPassword(password: string): Promise<string> {
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  return hash;
}

/**
 * Verifies a plain-text password against a bcrypt hash
 * 
 * @param password - The plain-text password to verify
 * @param hash - The bcrypt hash to compare against
 * @returns Promise<boolean> - True if password matches, false otherwise
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const isValid = await bcrypt.compare(password, hash);
  return isValid;
}
