/**
 * JWT Utility
 * 
 * Provides JWT token generation, validation, and decoding functionality.
 * Uses the jsonwebtoken library with configuration from environment variables.
 * 
 * Requirements:
 * - 2.1: Return a JWT token and user details on login
 * - 2.3: Generate JWT tokens that expire after a configurable duration (default 24 hours)
 * - 19.3: Validate JWT tokens for expiration and signature integrity
 */

import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { config } from '../config';

/**
 * JWT payload interface containing user information
 */
export interface JwtPayload {
  /** The unique identifier of the user */
  userId: string;
  /** The role of the user (user or admin) */
  role: 'user' | 'admin';
  /** Issued at timestamp (automatically added by JWT library) */
  iat?: number;
  /** Expiration timestamp (automatically added by JWT library) */
  exp?: number;
}

/**
 * Generates a JWT token for the given payload
 * 
 * @param payload - The user data to include in the token
 * @param expiresIn - Optional custom expiration time (e.g., '1h', '24h', '7d', '-1s')
 *                    Defaults to JWT_EXPIRES_IN environment variable or '24h'
 * @returns The signed JWT token string
 */
export function generateToken(
  payload: { userId: string; role: 'user' | 'admin' },
  expiresIn?: string
): string {
  const secret: Secret = config.jwt.secret;
  const expiration = expiresIn ?? config.jwt.expiresIn;

  // Cast expiration to SignOptions['expiresIn'] to satisfy TypeScript's strict type checking
  // The jsonwebtoken library accepts any string that the 'ms' package can parse
  const options = {
    expiresIn: expiration,
  } as SignOptions;

  return jwt.sign(
    { userId: payload.userId, role: payload.role },
    secret,
    options
  );
}

/**
 * Validates a JWT token and returns the decoded payload if valid
 * 
 * @param token - The JWT token to validate
 * @returns The decoded payload if valid, null if invalid or expired
 */
export function validateToken(token: string): JwtPayload | null {
  // Handle null, undefined, or empty tokens gracefully
  if (!token || typeof token !== 'string') {
    return null;
  }

  try {
    const secret = config.jwt.secret;
    const decoded = jwt.verify(token, secret) as JwtPayload;
    return decoded;
  } catch {
    // Return null for any validation errors (expired, invalid signature, malformed, etc.)
    return null;
  }
}

/**
 * Decodes a JWT token without verification (useful for inspection)
 * 
 * This function decodes the payload without checking the signature or expiration.
 * Use this only for debugging or inspection purposes, not for authentication.
 * 
 * @param token - The JWT token to decode
 * @returns The decoded payload or null if the token cannot be decoded
 */
export function decodeToken(token: string): JwtPayload | null {
  // Handle null, undefined, or empty tokens gracefully
  if (!token || typeof token !== 'string') {
    return null;
  }

  try {
    const decoded = jwt.decode(token) as JwtPayload | null;
    return decoded;
  } catch {
    // Return null for any decoding errors
    return null;
  }
}
