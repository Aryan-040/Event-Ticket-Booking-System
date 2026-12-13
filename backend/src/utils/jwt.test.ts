/**
 * JWT Utility Tests
 * 
 * TDD Red Phase: These tests define the expected behavior for the JWT
 * token generation and validation utility. They should FAIL initially 
 * until the implementation is complete.
 * 
 * Requirements:
 * - 2.1: Return a JWT token and user details on login
 * - 2.3: Generate JWT tokens that expire after a configurable duration (default 24 hours)
 * - 19.3: Validate JWT tokens for expiration and signature integrity
 */

import { generateToken, validateToken, decodeToken, JwtPayload } from './jwt';

describe('JWT Utility', () => {
  
  // Test data
  const testPayload: JwtPayload = {
    userId: 'test-user-id-123',
    role: 'user',
  };
  
  const adminPayload: JwtPayload = {
    userId: 'admin-user-id-456',
    role: 'admin',
  };
  
  describe('generateToken()', () => {
    
    it('should create a valid JWT string', () => {
      // Arrange & Act
      const token = generateToken(testPayload);
      
      // Assert
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      // JWT format: header.payload.signature (3 base64 parts separated by dots)
      expect(token.split('.')).toHaveLength(3);
    });
    
    it('should include user id in payload', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = validateToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
    });
    
    it('should include role in payload', () => {
      // Arrange
      const token = generateToken(adminPayload);
      
      // Act
      const decoded = validateToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.role).toBe('admin');
    });
    
    it('should include user id and role for regular user', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = validateToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe('test-user-id-123');
      expect(decoded?.role).toBe('user');
    });
    
    it('should generate different tokens for different payloads', () => {
      // Arrange & Act
      const token1 = generateToken(testPayload);
      const token2 = generateToken(adminPayload);
      
      // Assert
      expect(token1).not.toBe(token2);
    });
    
    it('should include expiration time (exp) in token', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = decodeToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.exp).toBeDefined();
      expect(typeof decoded?.exp).toBe('number');
    });
    
    it('should include issued at time (iat) in token', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = decodeToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.iat).toBeDefined();
      expect(typeof decoded?.iat).toBe('number');
    });
    
  });
  
  describe('validateToken()', () => {
    
    it('should return decoded payload for valid token', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = validateToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.role).toBe(testPayload.role);
    });
    
    it('should return null for expired token', () => {
      // Arrange
      // We need to generate a token that's already expired
      // This test uses a custom expiration to test expiry
      const expiredToken = generateToken(testPayload, '-1s'); // 1 second ago
      
      // Act
      const decoded = validateToken(expiredToken);
      
      // Assert
      expect(decoded).toBeNull();
    });
    
    it('should return null for invalid token signature', () => {
      // Arrange
      const validToken = generateToken(testPayload);
      // Tamper with the signature (last part of JWT)
      const parts = validToken.split('.');
      parts[2] = 'invalid-signature-tampered';
      const tamperedToken = parts.join('.');
      
      // Act
      const decoded = validateToken(tamperedToken);
      
      // Assert
      expect(decoded).toBeNull();
    });
    
    it('should return null for malformed token (not a valid JWT format)', () => {
      // Arrange
      const malformedTokens = [
        'not-a-jwt',
        'only.two.parts.extra',
        '',
        'header.payload', // missing signature
        'just-one-part',
        '...',
        null as unknown as string,
        undefined as unknown as string,
      ];
      
      // Act & Assert
      malformedTokens.forEach(malformedToken => {
        const decoded = validateToken(malformedToken);
        expect(decoded).toBeNull();
      });
    });
    
    it('should return null for token with invalid payload', () => {
      // Arrange
      // Create a token-like string with invalid base64 in payload
      const invalidPayloadToken = 'eyJhbGciOiJIUzI1NiJ9.!!!invalid-base64!!!.signature';
      
      // Act
      const decoded = validateToken(invalidPayloadToken);
      
      // Assert
      expect(decoded).toBeNull();
    });
    
    it('should return null for token signed with different secret', () => {
      // Arrange
      // This test assumes the implementation uses a secret from env
      // A token signed with a different secret should fail validation
      const validToken = generateToken(testPayload);
      
      // We can't easily generate a token with different secret in this test,
      // but we can verify that our token validates correctly
      // and a completely fabricated one doesn't
      const fabricatedToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ0ZXN0Iiwicm9sZSI6InVzZXIifQ.wrong-signature';
      
      // Act
      const validDecoded = validateToken(validToken);
      const invalidDecoded = validateToken(fabricatedToken);
      
      // Assert
      expect(validDecoded).not.toBeNull();
      expect(invalidDecoded).toBeNull();
    });
    
  });
  
  describe('decodeToken()', () => {
    
    it('should decode token without verification', () => {
      // Arrange
      const token = generateToken(testPayload);
      // Tamper with signature
      const parts = token.split('.');
      parts[2] = 'tampered-signature';
      const tamperedToken = parts.join('.');
      
      // Act
      const decoded = decodeToken(tamperedToken);
      
      // Assert
      // decodeToken should still return payload even with invalid signature
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.role).toBe(testPayload.role);
    });
    
    it('should decode and return payload with standard JWT claims', () => {
      // Arrange
      const token = generateToken(testPayload);
      
      // Act
      const decoded = decodeToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.role).toBe(testPayload.role);
      expect(decoded?.iat).toBeDefined(); // issued at
      expect(decoded?.exp).toBeDefined(); // expiration
    });
    
    it('should return null for malformed token that cannot be decoded', () => {
      // Arrange
      const malformedTokens = [
        'not-a-jwt',
        '',
        null as unknown as string,
        undefined as unknown as string,
      ];
      
      // Act & Assert
      malformedTokens.forEach(malformedToken => {
        const decoded = decodeToken(malformedToken);
        expect(decoded).toBeNull();
      });
    });
    
    it('should decode expired token (useful for inspection)', () => {
      // Arrange
      const expiredToken = generateToken(testPayload, '-1s');
      
      // Act
      const decoded = decodeToken(expiredToken);
      
      // Assert
      // decodeToken should still decode expired tokens for inspection
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
    });
    
  });
  
  describe('Token Expiration', () => {
    
    it('should expire after configured duration', () => {
      // Arrange
      const token = generateToken(testPayload);
      const decoded = decodeToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.exp).toBeDefined();
      expect(decoded?.iat).toBeDefined();
      
      // The exp should be greater than iat
      expect(decoded!.exp).toBeGreaterThan(decoded!.iat!);
    });
    
    it('should allow custom expiration time', () => {
      // Arrange
      const shortExpiryToken = generateToken(testPayload, '1m'); // 1 minute
      const decoded = decodeToken(shortExpiryToken);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.exp).toBeDefined();
      expect(decoded?.iat).toBeDefined();
      
      // For 1 minute expiry, exp - iat should be approximately 60 seconds
      const expiryDuration = decoded!.exp! - decoded!.iat!;
      expect(expiryDuration).toBe(60); // 60 seconds
    });
    
    it('should use default expiration when not specified', () => {
      // Arrange
      // Store original env value
      const originalExpiry = process.env.JWT_EXPIRES_IN;
      
      // Test uses the default from setup.ts which is '1h'
      const token = generateToken(testPayload);
      const decoded = decodeToken(token);
      
      // Assert
      expect(decoded).not.toBeNull();
      expect(decoded?.exp).toBeDefined();
      expect(decoded?.iat).toBeDefined();
      
      // Default from test setup is 1h = 3600 seconds
      const expiryDuration = decoded!.exp! - decoded!.iat!;
      expect(expiryDuration).toBe(3600);
      
      // Restore original value
      process.env.JWT_EXPIRES_IN = originalExpiry;
    });
    
  });
  
});
