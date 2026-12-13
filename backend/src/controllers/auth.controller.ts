/**
 * AuthController
 * 
 * Handles HTTP request/response for authentication endpoints.
 * Delegates business logic to AuthService.
 * 
 * Requirements covered:
 * - 1.1: Register new user and return success response (excluding password)
 * - 1.2: Reject duplicate email registration
 * - 1.3: Reject invalid email format
 * - 1.4: Reject password shorter than 8 characters
 * - 2.1: Return JWT token and user details on successful login
 * - 2.2: Reject invalid credentials without revealing which field was incorrect
 * - 3.1: Create admin user accounts
 * - 3.2: Reject non-admin admin registration attempts
 * - 3.3: Bootstrap admin registration when no admins exist
 */

import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { userRepository } from '../repositories/user.repository';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

// Create a singleton AuthService instance with the userRepository
const authService = new AuthService(userRepository);

/**
 * AuthController handles all authentication-related HTTP endpoints.
 */
export class AuthController {
  /**
   * Register a new user account.
   * 
   * POST /api/auth/register
   * 
   * Request body:
   * - email: string - User email (must be valid format)
   * - password: string - User password (min 8 characters)
   * - name: string - User display name
   * 
   * Response:
   * - 201: { user: { id, email, name, role, createdAt, updatedAt } }
   * - 400: Validation error (invalid email, short password)
   * - 409: Conflict error (email already registered)
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.register(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login with existing credentials.
   * 
   * POST /api/auth/login
   * 
   * Request body:
   * - email: string - User email
   * - password: string - User password
   * 
   * Response:
   * - 200: { token: string, user: { id, email, name, role, createdAt, updatedAt } }
   * - 401: Authentication error (invalid credentials - generic message)
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Register a new admin account.
   * 
   * POST /api/auth/register-admin
   * 
   * This endpoint has special behavior:
   * - If no admins exist (bootstrap): No authentication required
   * - If admins exist: Requires authenticated admin user
   * 
   * Request body:
   * - email: string - Admin email (must be valid format)
   * - password: string - Admin password (min 8 characters)
   * - name: string - Admin display name
   * 
   * Response:
   * - 201: { user: { id, email, name, role: 'admin', createdAt, updatedAt } }
   * - 400: Validation error (invalid email, short password)
   * - 403: Forbidden error (non-admin trying to create admin when admins exist)
   * - 409: Conflict error (email already registered)
   */
  async registerAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      // Pass the userId from JWT if authenticated, let service handle lookup
      const requestingUserId = req.user?.userId;

      const result = await authService.registerAdmin(req.body, requestingUserId);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const authController = new AuthController();
