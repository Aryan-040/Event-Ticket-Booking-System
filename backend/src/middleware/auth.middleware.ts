/**
 * Authentication Middleware
 * 
 * Provides middleware functions for JWT authentication and role-based authorization.
 * 
 * Requirements covered:
 * - 19.1: Return 401 Unauthorized when request lacks valid JWT token
 * - 19.2: Return 403 Forbidden when non-admin user accesses admin-only endpoint
 * - 19.3: Validate JWT tokens for expiration and signature integrity
 */

import { Request, Response, NextFunction } from 'express';
import { validateToken, JwtPayload } from '../utils/jwt';

/**
 * Extended Request interface with authenticated user data
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: 'user' | 'admin';
  };
}

/**
 * Middleware to authenticate requests using JWT
 * 
 * Validates the Authorization header and extracts user information from the token.
 * Attaches the user object to the request if authentication is successful.
 * 
 * @param req - Express request object
 * @param res - Express response object
 * @param next - Express next function
 * 
 * @returns 401 Unauthorized if:
 *   - No Authorization header is provided
 *   - Authorization header doesn't start with "Bearer "
 *   - Token is invalid or expired
 */
export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  // 1. Get Authorization header
  const authHeader = req.headers.authorization;

  // 2. Check if Authorization header exists and is not empty
  if (!authHeader || authHeader.trim() === '') {
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'No authorization token provided',
      },
    });
    return;
  }

  // 3. Check format: must start with "Bearer " (case-sensitive)
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Invalid authorization format. Expected: Bearer <token>',
      },
    });
    return;
  }

  // 4. Extract the token (everything after "Bearer ")
  const token = authHeader.slice(7); // "Bearer ".length === 7

  // 5. Check if token is not empty
  if (!token || token.trim() === '') {
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'No token provided after Bearer',
      },
    });
    return;
  }

  // 6. Validate token using validateToken()
  const payload: JwtPayload | null = validateToken(token);

  // 7. If invalid/expired: return 401
  if (!payload) {
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'Invalid or expired token',
      },
    });
    return;
  }

  // 8. Attach user (userId, role) to request
  req.user = {
    userId: payload.userId,
    role: payload.role,
  };

  // 9. Call next()
  next();
}

/**
 * Middleware to require admin role
 * 
 * Must be used AFTER authenticate middleware.
 * Checks if the authenticated user has the 'admin' role.
 * 
 * @param req - Express request object (with user attached by authenticate middleware)
 * @param res - Express response object
 * @param next - Express next function
 * 
 * @returns 403 Forbidden if:
 *   - No user is attached to the request (authenticate middleware wasn't run)
 *   - User role is not 'admin'
 */
export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  // 1. Check if req.user exists
  if (!req.user) {
    res.status(403).json({
      error: {
        code: 'FORBIDDEN_ERROR',
        message: 'Access denied. Admin privileges required.',
      },
    });
    return;
  }

  // 2. Check if req.user.role === 'admin'
  if (req.user.role !== 'admin') {
    res.status(403).json({
      error: {
        code: 'FORBIDDEN_ERROR',
        message: 'Access denied. Admin privileges required.',
      },
    });
    return;
  }

  // 3. Call next()
  next();
}
