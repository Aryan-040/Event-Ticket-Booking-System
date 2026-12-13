/**
 * Auth Routes
 * 
 * Defines Express routes for authentication endpoints.
 * 
 * Routes:
 * - POST /api/auth/register - User registration
 * - POST /api/auth/login - User login
 * - POST /api/auth/register-admin - Admin registration (bootstrap or admin-only)
 * 
 * Requirements covered:
 * - 1.1-1.5: User registration
 * - 2.1-2.3: User login
 * - 3.1-3.3: Admin registration
 */

import { Router, Response, NextFunction } from 'express';
import { authController } from '../controllers/auth.controller';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const router = Router();

/**
 * POST /api/auth/register
 * 
 * Register a new user account.
 * No authentication required.
 */
router.post('/register', authController.register.bind(authController));

/**
 * POST /api/auth/login
 * 
 * Login with credentials and receive JWT token.
 * No authentication required.
 */
router.post('/login', authController.login.bind(authController));

/**
 * POST /api/auth/register-admin
 * 
 * Register a new admin account.
 * 
 * Special behavior:
 * - If no admins exist (bootstrap mode): No authentication required
 * - If admins exist: Requires authenticated admin user
 * 
 * This middleware handles the optional authentication:
 * - Attempts to authenticate but doesn't fail if no token is provided
 * - The AuthService will check bootstrap condition and permissions
 */
router.post(
  '/register-admin',
  optionalAuthenticate,
  authController.registerAdmin.bind(authController)
);

/**
 * Optional authentication middleware.
 * 
 * Similar to authenticate middleware but doesn't fail if no token is provided.
 * This allows the register-admin endpoint to work both:
 * - Without auth (bootstrap mode when no admins exist)
 * - With auth (admin creating another admin)
 */
function optionalAuthenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  // Get Authorization header
  const authHeader = req.headers.authorization;

  // If no Authorization header, continue without user (for bootstrap)
  if (!authHeader || authHeader.trim() === '') {
    next();
    return;
  }

  // If Authorization header doesn't start with "Bearer ", continue without user
  if (!authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  // Extract token
  const token = authHeader.slice(7); // "Bearer ".length === 7

  // If token is empty, continue without user
  if (!token || token.trim() === '') {
    next();
    return;
  }

  // Try to validate token - if valid, attach user; if not, continue anyway
  // Import validateToken from jwt utils
  const { validateToken } = require('../utils/jwt');
  const payload = validateToken(token);

  if (payload) {
    // Token is valid, attach user to request
    req.user = {
      userId: payload.userId,
      role: payload.role,
    };
  }
  // If token is invalid, we just don't attach user
  // The AuthService will handle permission checking

  next();
}

export default router;
