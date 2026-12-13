/**
 * Authentication Middleware Tests
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the authenticate and requireAdmin middleware.
 * 
 * Requirements covered:
 * - 19.1: Return 401 Unauthorized when request lacks valid JWT token
 * - 19.2: Return 403 Forbidden when non-admin user accesses admin-only endpoint
 * - 19.3: Validate JWT tokens for expiration and signature integrity
 */

import { Response } from 'express';
import { authenticate, requireAdmin, AuthenticatedRequest } from './auth.middleware';
import { validateToken } from '../utils/jwt';

// Mock the JWT utility
jest.mock('../utils/jwt', () => ({
  validateToken: jest.fn(),
}));

describe('Auth Middleware', () => {
  // Mock Express request, response, and next function
  let mockRequest: Partial<AuthenticatedRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  const mockValidateToken = validateToken as jest.MockedFunction<typeof validateToken>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup fresh mocks for each test
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnThis();
    
    mockRequest = {
      headers: {},
    };
    
    mockResponse = {
      status: mockStatus,
      json: mockJson,
    };
    
    mockNext = jest.fn();
  });

  /**
   * authenticate middleware tests
   * 
   * Requirements:
   * - 19.1: Return 401 Unauthorized when request lacks valid JWT token
   * - 19.3: Validate JWT tokens for expiration and signature integrity
   */
  describe('authenticate', () => {
    describe('successful authentication', () => {
      it('should call next() with user attached to request for valid token', () => {
        // Arrange
        const validToken = 'valid.jwt.token';
        const decodedPayload = {
          userId: 'user-123',
          role: 'user' as const,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
        };
        
        mockRequest.headers = {
          authorization: `Bearer ${validToken}`,
        };
        mockValidateToken.mockReturnValueOnce(decodedPayload);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith(); // Called without arguments (no error)
        expect(mockStatus).not.toHaveBeenCalled();
        expect(mockJson).not.toHaveBeenCalled();
      });

      it('should attach user (userId, role) to request object', () => {
        // Arrange
        const validToken = 'valid.jwt.token';
        const decodedPayload = {
          userId: 'user-456',
          role: 'admin' as const,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
        };
        
        mockRequest.headers = {
          authorization: `Bearer ${validToken}`,
        };
        mockValidateToken.mockReturnValueOnce(decodedPayload);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockRequest.user).toBeDefined();
        expect(mockRequest.user?.userId).toBe('user-456');
        expect(mockRequest.user?.role).toBe('admin');
      });

      it('should validate the token using validateToken function', () => {
        // Arrange
        const validToken = 'my.jwt.token';
        const decodedPayload = {
          userId: 'user-789',
          role: 'user' as const,
        };
        
        mockRequest.headers = {
          authorization: `Bearer ${validToken}`,
        };
        mockValidateToken.mockReturnValueOnce(decodedPayload);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockValidateToken).toHaveBeenCalledTimes(1);
        expect(mockValidateToken).toHaveBeenCalledWith(validToken);
      });
    });

    describe('missing or malformed Authorization header', () => {
      it('should return 401 when no Authorization header provided', () => {
        // Arrange
        mockRequest.headers = {}; // No authorization header

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when Authorization header is empty', () => {
        // Arrange
        mockRequest.headers = {
          authorization: '',
        };

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when Authorization header doesn\'t start with "Bearer "', () => {
        // Arrange
        mockRequest.headers = {
          authorization: 'Basic some.token.here',
        };

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when only "Bearer" is provided without token', () => {
        // Arrange
        mockRequest.headers = {
          authorization: 'Bearer ',
        };

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when "Bearer" is lowercase', () => {
        // Arrange
        mockRequest.headers = {
          authorization: 'bearer valid.jwt.token',
        };
        // Note: Most implementations are case-sensitive for "Bearer"
        // If your implementation is case-insensitive, adjust this test

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockNext).not.toHaveBeenCalled();
      });
    });

    describe('invalid or expired token', () => {
      it('should return 401 when token is invalid', () => {
        // Arrange
        const invalidToken = 'invalid.jwt.token';
        mockRequest.headers = {
          authorization: `Bearer ${invalidToken}`,
        };
        mockValidateToken.mockReturnValueOnce(null); // Invalid token returns null

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when token is expired', () => {
        // Arrange
        const expiredToken = 'expired.jwt.token';
        mockRequest.headers = {
          authorization: `Bearer ${expiredToken}`,
        };
        // validateToken returns null for expired tokens
        mockValidateToken.mockReturnValueOnce(null);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 401 when token has invalid signature', () => {
        // Arrange
        const tampered = 'tampered.jwt.token';
        mockRequest.headers = {
          authorization: `Bearer ${tampered}`,
        };
        // validateToken returns null for tokens with invalid signatures
        mockValidateToken.mockReturnValueOnce(null);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(401);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'AUTHENTICATION_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should not attach user to request when token is invalid', () => {
        // Arrange
        const invalidToken = 'invalid.jwt.token';
        mockRequest.headers = {
          authorization: `Bearer ${invalidToken}`,
        };
        mockValidateToken.mockReturnValueOnce(null);

        // Act
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockRequest.user).toBeUndefined();
      });
    });
  });

  /**
   * requireAdmin middleware tests
   * 
   * Requirements:
   * - 19.2: Return 403 Forbidden when non-admin user accesses admin-only endpoint
   */
  describe('requireAdmin', () => {
    describe('successful admin authorization', () => {
      it('should call next() when user is admin', () => {
        // Arrange - User is already attached by authenticate middleware
        mockRequest.user = {
          userId: 'admin-123',
          role: 'admin',
        };

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith(); // Called without arguments
        expect(mockStatus).not.toHaveBeenCalled();
        expect(mockJson).not.toHaveBeenCalled();
      });

      it('should work after authenticate middleware (integration-style)', () => {
        // Arrange - Simulate authenticate middleware having run
        const validToken = 'valid.admin.token';
        const adminPayload = {
          userId: 'admin-456',
          role: 'admin' as const,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
        };
        
        mockRequest.headers = {
          authorization: `Bearer ${validToken}`,
        };
        mockValidateToken.mockReturnValueOnce(adminPayload);

        // Act - Run authenticate first
        authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);
        
        // Reset next mock for second middleware call
        mockNext.mockClear();
        
        // Act - Then run requireAdmin
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith();
        expect(mockRequest.user?.role).toBe('admin');
      });
    });

    describe('forbidden access', () => {
      it('should return 403 when user is not admin', () => {
        // Arrange - Regular user attached
        mockRequest.user = {
          userId: 'user-123',
          role: 'user',
        };

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(403);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'FORBIDDEN_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 403 when no user attached to request', () => {
        // Arrange - No user attached (authenticate middleware wasn't run or failed)
        // We don't set user, so it remains undefined by default from mockRequest

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(403);
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'FORBIDDEN_ERROR',
            message: expect.any(String),
          },
        });
        expect(mockNext).not.toHaveBeenCalled();
      });

      it('should return 403 with appropriate error message for non-admin', () => {
        // Arrange
        mockRequest.user = {
          userId: 'user-123',
          role: 'user',
        };

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'FORBIDDEN_ERROR',
            message: expect.stringMatching(/access denied|admin|forbidden|not authorized/i),
          },
        });
      });

      it('should return 403 with appropriate error message when no user', () => {
        // Arrange - Don't set user (remains undefined from mockRequest initialization)

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockJson).toHaveBeenCalledWith({
          error: {
            code: 'FORBIDDEN_ERROR',
            message: expect.stringMatching(/access denied|admin|forbidden|not authorized/i),
          },
        });
      });
    });

    describe('middleware chain behavior', () => {
      it('should not modify the user object', () => {
        // Arrange
        const originalUser = {
          userId: 'admin-123',
          role: 'admin' as const,
        };
        mockRequest.user = { ...originalUser };

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockRequest.user).toEqual(originalUser);
      });

      it('should work with both user roles in sequence (admin first, then same request)', () => {
        // Arrange - Admin user
        mockRequest.user = {
          userId: 'admin-123',
          role: 'admin',
        };

        // Act
        requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

        // Assert
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockStatus).not.toHaveBeenCalled();
      });
    });
  });

  /**
   * Integration tests - authenticate and requireAdmin together
   */
  describe('authenticate + requireAdmin integration', () => {
    it('should allow admin users through both middleware', () => {
      // Arrange
      const validToken = 'valid.admin.token';
      const adminPayload = {
        userId: 'admin-789',
        role: 'admin' as const,
      };
      
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };
      mockValidateToken.mockReturnValueOnce(adminPayload);

      // Act - Simulate middleware chain
      authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);
      
      // Verify authenticate passed
      expect(mockNext).toHaveBeenCalled();
      mockNext.mockClear();
      
      requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockStatus).not.toHaveBeenCalled();
    });

    it('should block regular users at requireAdmin after successful authentication', () => {
      // Arrange
      const validToken = 'valid.user.token';
      const userPayload = {
        userId: 'user-789',
        role: 'user' as const,
      };
      
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };
      mockValidateToken.mockReturnValueOnce(userPayload);

      // Act - Simulate middleware chain
      authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);
      
      // Verify authenticate passed
      expect(mockNext).toHaveBeenCalled();
      mockNext.mockClear();
      
      requireAdmin(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

      // Assert - Should be blocked at requireAdmin
      expect(mockStatus).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should block at authenticate when token is invalid', () => {
      // Arrange
      const invalidToken = 'invalid.jwt.token';
      mockRequest.headers = {
        authorization: `Bearer ${invalidToken}`,
      };
      mockValidateToken.mockReturnValueOnce(null);

      // Act
      authenticate(mockRequest as AuthenticatedRequest, mockResponse as Response, mockNext);

      // Assert - Should be blocked at authenticate, never reach requireAdmin
      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
      
      // User should not be attached
      expect(mockRequest.user).toBeUndefined();
    });
  });
});
