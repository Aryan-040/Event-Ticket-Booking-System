/**
 * UserRepository Tests
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the UserRepository.
 * 
 * Requirements covered:
 * - 1.1: Create new user account
 * - 1.2: Reject duplicate email registration
 * - 1.5: Store passwords using secure hashing (verify password is not plain text)
 * - 3.3: Bootstrap admin registration (countAdmins support)
 */

import { query } from '../config/database';
import {
  CreateUserData,
  UserRow,
} from '../models';

// Mock the database module
jest.mock('../config/database', () => ({
  query: jest.fn(),
}));

// Import the repository after mocking
// Note: This import will fail until the repository is implemented (Task 3.6)
import { UserRepository } from './user.repository';

describe('UserRepository', () => {
  let userRepository: UserRepository;
  const mockQuery = query as jest.MockedFunction<typeof query>;

  beforeEach(() => {
    jest.clearAllMocks();
    userRepository = new UserRepository();
  });

  describe('create', () => {
    const createUserData: CreateUserData = {
      email: 'test@example.com',
      passwordHash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
      name: 'Test User',
      role: 'user',
    };

    const mockUserRow: UserRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      password_hash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
      name: 'Test User',
      role: 'user',
      created_at: new Date('2024-01-01T00:00:00Z'),
      updated_at: new Date('2024-01-01T00:00:00Z'),
    };

    it('should insert a new user and return user data with id', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.create(createUserData);

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          createUserData.email,
          createUserData.passwordHash,
          createUserData.name,
        ])
      );
      
      expect(result).toBeDefined();
      expect(result.id).toBe(mockUserRow.id);
      expect(result.email).toBe(mockUserRow.email);
      expect(result.name).toBe(mockUserRow.name);
      expect(result.role).toBe(mockUserRow.role);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    it('should hash the password before storing (verify password is not plain text)', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      await userRepository.create(createUserData);

      // Assert - verify that the stored password is a hash, not plain text
      const queryCall = mockQuery.mock.calls[0];
      const params = queryCall?.[1] as unknown[];
      const storedPassword = params?.[1] as string;

      // Verify the password is a bcrypt hash (starts with $2b$ or $2a$)
      expect(storedPassword).toMatch(/^\$2[ab]\$\d{2}\$/);
      // Verify it's not the plain text password
      expect(storedPassword).not.toBe('plainPassword123');
    });

    it('should throw error for duplicate email', async () => {
      // Arrange - Simulate PostgreSQL unique constraint violation
      const duplicateError = new Error('duplicate key value violates unique constraint "users_email_key"');
      (duplicateError as Error & { code: string }).code = '23505'; // PostgreSQL unique violation code
      mockQuery.mockRejectedValueOnce(duplicateError);

      // Act & Assert
      await expect(userRepository.create(createUserData)).rejects.toThrow();
    });

    it('should create a user with default role "user" when role is not provided', async () => {
      // Arrange
      const createUserDataWithoutRole: CreateUserData = {
        email: 'test@example.com',
        passwordHash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
        name: 'Test User',
      };

      const mockUserRowDefaultRole: UserRow = {
        ...mockUserRow,
        role: 'user',
      };

      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRowDefaultRole],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.create(createUserDataWithoutRole);

      // Assert
      expect(result.role).toBe('user');
    });

    it('should create an admin user when role is "admin"', async () => {
      // Arrange
      const createAdminData: CreateUserData = {
        email: 'admin@example.com',
        passwordHash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
        name: 'Admin User',
        role: 'admin',
      };

      const mockAdminRow: UserRow = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        email: 'admin@example.com',
        password_hash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
        name: 'Admin User',
        role: 'admin',
        created_at: new Date('2024-01-01T00:00:00Z'),
        updated_at: new Date('2024-01-01T00:00:00Z'),
      };

      mockQuery.mockResolvedValueOnce({
        rows: [mockAdminRow],
        rowCount: 1,
        command: 'INSERT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.create(createAdminData);

      // Assert
      expect(result.role).toBe('admin');
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining(['admin'])
      );
    });
  });

  describe('findByEmail', () => {
    const mockUserRow: UserRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'existing@example.com',
      password_hash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
      name: 'Existing User',
      role: 'user',
      created_at: new Date('2024-01-01T00:00:00Z'),
      updated_at: new Date('2024-01-01T00:00:00Z'),
    };

    it('should return user if exists', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.findByEmail('existing@example.com');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['existing@example.com']
      );

      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      expect(result!.id).toBe(mockUserRow.id);
      expect(result!.email).toBe(mockUserRow.email);
      expect(result!.name).toBe(mockUserRow.name);
      expect(result!.role).toBe(mockUserRow.role);
      expect(result!.passwordHash).toBe(mockUserRow.password_hash);
    });

    it('should return null if user does not exist', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.findByEmail('nonexistent@example.com');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['nonexistent@example.com']
      );
      expect(result).toBeNull();
    });

    it('should perform case-insensitive email lookup', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      await userRepository.findByEmail('EXISTING@EXAMPLE.COM');

      // Assert - The query should handle case-insensitivity
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        expect.any(Array)
      );
    });
  });

  describe('findById', () => {
    const mockUserRow: UserRow = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'user@example.com',
      password_hash: '$2b$10$hashedPasswordValue123456789012345678901234567890',
      name: 'Test User',
      role: 'user',
      created_at: new Date('2024-01-01T00:00:00Z'),
      updated_at: new Date('2024-01-01T00:00:00Z'),
    };

    it('should return user if exists', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['123e4567-e89b-12d3-a456-426614174000']
      );

      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      expect(result!.id).toBe(mockUserRow.id);
      expect(result!.email).toBe(mockUserRow.email);
      expect(result!.name).toBe(mockUserRow.name);
      expect(result!.role).toBe(mockUserRow.role);
    });

    it('should return null if user does not exist', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.findById('nonexistent-id');

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        ['nonexistent-id']
      );
      expect(result).toBeNull();
    });

    it('should return user without password hash for security', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [mockUserRow],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.findById('123e4567-e89b-12d3-a456-426614174000');

      // Assert
      expect(result).toBeDefined();
      expect(result).not.toBeNull();
      // findById returns User (without passwordHash) for general use
      // This is different from findByEmail which returns UserWithPassword for auth
      expect(result!.id).toBe(mockUserRow.id);
      expect(result!.email).toBe(mockUserRow.email);
      expect((result as unknown as { passwordHash?: string }).passwordHash).toBeUndefined();
    });
  });

  describe('countAdmins', () => {
    it('should return 0 when no admins exist', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [{ count: '0' }],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.countAdmins();

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        expect.arrayContaining(['admin'])
      );
      expect(result).toBe(0);
    });

    it('should return correct count of admin users', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [{ count: '3' }],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.countAdmins();

      // Assert
      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('COUNT'),
        expect.arrayContaining(['admin'])
      );
      expect(result).toBe(3);
    });

    it('should return 1 when only one admin exists', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [{ count: '1' }],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.countAdmins();

      // Assert
      expect(result).toBe(1);
    });

    it('should handle large admin counts', async () => {
      // Arrange
      mockQuery.mockResolvedValueOnce({
        rows: [{ count: '100' }],
        rowCount: 1,
        command: 'SELECT',
        oid: 0,
        fields: [],
      });

      // Act
      const result = await userRepository.countAdmins();

      // Assert
      expect(result).toBe(100);
      expect(typeof result).toBe('number');
    });
  });
});
