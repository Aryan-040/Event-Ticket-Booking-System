/**
 * Password Hashing Utility Tests
 * 
 * TDD Red Phase: These tests define the expected behavior for the password
 * hashing utility. They should FAIL initially until the implementation is complete.
 * 
 * Requirements: 1.5 - The System SHALL store user passwords using secure hashing 
 * (bcrypt) and never store or return plain-text passwords.
 */

import { hashPassword, verifyPassword } from './password';

describe('Password Hashing Utility', () => {
  
  describe('hashPassword()', () => {
    
    it('should return a hashed string different from input', async () => {
      // Arrange
      const plainPassword = 'TestPassword123!';
      
      // Act
      const hashedPassword = await hashPassword(plainPassword);
      
      // Assert
      expect(hashedPassword).toBeDefined();
      expect(typeof hashedPassword).toBe('string');
      expect(hashedPassword).not.toBe(plainPassword);
      expect(hashedPassword.length).toBeGreaterThan(plainPassword.length);
    });
    
    it('should produce different hashes for the same password (due to salt)', async () => {
      // Arrange
      const plainPassword = 'SamePassword456!';
      
      // Act
      const hash1 = await hashPassword(plainPassword);
      const hash2 = await hashPassword(plainPassword);
      
      // Assert
      expect(hash1).not.toBe(hash2);
    });
    
    it('should produce a hash with bcrypt format', async () => {
      // Arrange
      const plainPassword = 'BcryptFormatTest789!';
      
      // Act
      const hashedPassword = await hashPassword(plainPassword);
      
      // Assert
      // bcrypt hashes start with $2a$, $2b$, or $2y$ followed by cost factor
      // Format: $2b$<cost>$<22-char-salt><31-char-hash>
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d{2}\$.{53}$/);
    });
    
    it('should handle special characters in password', async () => {
      // Arrange
      const passwordWithSpecialChars = 'P@ss!w0rd#$%^&*()_+=[]{}|;:,.<>?';
      
      // Act
      const hashedPassword = await hashPassword(passwordWithSpecialChars);
      
      // Assert
      expect(hashedPassword).toBeDefined();
      expect(typeof hashedPassword).toBe('string');
      expect(hashedPassword).not.toBe(passwordWithSpecialChars);
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d{2}\$.{53}$/);
    });
    
  });
  
  describe('verifyPassword()', () => {
    
    it('should return true for correct password', async () => {
      // Arrange
      const plainPassword = 'CorrectPassword123!';
      const hashedPassword = await hashPassword(plainPassword);
      
      // Act
      const isValid = await verifyPassword(plainPassword, hashedPassword);
      
      // Assert
      expect(isValid).toBe(true);
    });
    
    it('should return false for incorrect password', async () => {
      // Arrange
      const correctPassword = 'CorrectPassword123!';
      const wrongPassword = 'WrongPassword456!';
      const hashedPassword = await hashPassword(correctPassword);
      
      // Act
      const isValid = await verifyPassword(wrongPassword, hashedPassword);
      
      // Assert
      expect(isValid).toBe(false);
    });
    
    it('should return false for empty password', async () => {
      // Arrange
      const originalPassword = 'OriginalPassword123!';
      const hashedPassword = await hashPassword(originalPassword);
      const emptyPassword = '';
      
      // Act
      const isValid = await verifyPassword(emptyPassword, hashedPassword);
      
      // Assert
      expect(isValid).toBe(false);
    });
    
  });
  
});
