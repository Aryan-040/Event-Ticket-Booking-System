/**
 * AuthService Tests - Register and Login Methods
 * 
 * TDD Red Phase: These tests are written FIRST before the implementation.
 * They define the expected behavior of the AuthService methods.
 * 
 * Requirements covered:
 * - 1.1: Create new user account and return success response (without password)
 * - 1.2: Reject duplicate email registration with ConflictError
 * - 1.3: Reject invalid email format with ValidationError
 * - 1.4: Reject password shorter than 8 characters with ValidationError
 * - 1.5: Store passwords using secure hashing (bcrypt)
 * - 2.1: Return JWT token and user details on successful login
 * - 2.2: Reject invalid credentials without revealing which field was incorrect
 */

import { AuthService } from './auth.service';
import { UserRepository } from '../repositories/user.repository';
import { ValidationError, ConflictError, AuthenticationError, ForbiddenError } from '../middleware/errors';
import { hashPassword, verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { RegisterDTO, LoginDTO, User, UserWithPassword } from '../models';

// Mock the UserRepository
jest.mock('../repositories/user.repository');

// Mock the password utility
jest.mock('../utils/password', () => ({
  hashPassword: jest.fn(),
  verifyPassword: jest.fn(),
}));

// Mock the JWT utility
jest.mock('../utils/jwt', () => ({
  generateToken: jest.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let mockUserRepository: jest.Mocked<UserRepository>;
  const mockHashPassword = hashPassword as jest.MockedFunction<typeof hashPassword>;
  const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
  const mockGenerateToken = generateToken as jest.MockedFunction<typeof generateToken>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Create a fresh mock instance for each test
    mockUserRepository = new UserRepository() as jest.Mocked<UserRepository>;
    
    // Setup default mock implementations
    mockUserRepository.findByEmail = jest.fn();
    mockUserRepository.create = jest.fn();
    mockUserRepository.findById = jest.fn();
    mockUserRepository.countAdmins = jest.fn();
    
    // Create AuthService with mocked repository
    authService = new AuthService(mockUserRepository);
  });

  describe('register', () => {
    const validRegisterData: RegisterDTO = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    const mockCreatedUser: User = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      name: 'Test User',
      role: 'user',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    describe('successful registration', () => {
      it('should create user and return user response (without password)', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(null); // No existing user
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedPasswordValue');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedUser);

        // Act
        const result = await authService.register(validRegisterData);

        // Assert
        expect(result).toBeDefined();
        expect(result.user).toBeDefined();
        expect(result.user.id).toBe(mockCreatedUser.id);
        expect(result.user.email).toBe(mockCreatedUser.email);
        expect(result.user.name).toBe(mockCreatedUser.name);
        expect(result.user.role).toBe('user');
        
        // Verify password is NOT in response
        expect((result.user as unknown as { password?: string }).password).toBeUndefined();
        expect((result.user as unknown as { passwordHash?: string }).passwordHash).toBeUndefined();
      });

      it('should hash the password before storing', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedPasswordValue');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedUser);

        // Act
        await authService.register(validRegisterData);

        // Assert
        expect(mockHashPassword).toHaveBeenCalledTimes(1);
        expect(mockHashPassword).toHaveBeenCalledWith(validRegisterData.password);
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: validRegisterData.email.toLowerCase(),
            passwordHash: '$2b$10$hashedPasswordValue',
            name: validRegisterData.name.trim(),
          })
        );
      });

      it('should normalize email to lowercase', async () => {
        // Arrange
        const dataWithUppercaseEmail: RegisterDTO = {
          email: 'TEST@EXAMPLE.COM',
          password: 'password123',
          name: 'Test User',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedPasswordValue');
        mockUserRepository.create.mockResolvedValueOnce({
          ...mockCreatedUser,
          email: 'test@example.com', // normalized
        });

        // Act
        const result = await authService.register(dataWithUppercaseEmail);

        // Assert
        expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'test@example.com',
          })
        );
        expect(result.user.email).toBe('test@example.com');
      });

      it('should trim whitespace from name and email', async () => {
        // Arrange
        const dataWithWhitespace: RegisterDTO = {
          email: '  test@example.com  ',
          password: 'password123',
          name: '  Test User  ',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedPasswordValue');
        mockUserRepository.create.mockResolvedValueOnce({
          ...mockCreatedUser,
          name: 'Test User',
          email: 'test@example.com',
        });

        // Act
        const result = await authService.register(dataWithWhitespace);

        // Assert
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'test@example.com',
            name: 'Test User',
          })
        );
        expect(result.user.name).toBe('Test User');
        expect(result.user.email).toBe('test@example.com');
      });
    });

    describe('validation errors', () => {
      it('should throw ValidationError for invalid email format', async () => {
        // Arrange
        const invalidEmailData: RegisterDTO = {
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(invalidEmailData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(authService.register(invalidEmailData))
          .rejects
          .toThrow(/invalid email/i);
        
        // Verify repository was NOT called
        expect(mockUserRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ValidationError for email without @ symbol', async () => {
        // Arrange
        const noAtEmail: RegisterDTO = {
          email: 'testemail.com',
          password: 'password123',
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(noAtEmail))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for email without domain', async () => {
        // Arrange
        const noDomainEmail: RegisterDTO = {
          email: 'test@',
          password: 'password123',
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(noDomainEmail))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for password shorter than 8 characters', async () => {
        // Arrange
        const shortPasswordData: RegisterDTO = {
          email: 'test@example.com',
          password: 'short1',  // Only 6 characters
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(shortPasswordData))
          .rejects
          .toThrow(ValidationError);
        
        await expect(authService.register(shortPasswordData))
          .rejects
          .toThrow(/password.*8 characters/i);
        
        // Verify repository was NOT called
        expect(mockUserRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ValidationError for password with exactly 7 characters', async () => {
        // Arrange
        const sevenCharPassword: RegisterDTO = {
          email: 'test@example.com',
          password: 'pass123',  // Exactly 7 characters
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(sevenCharPassword))
          .rejects
          .toThrow(ValidationError);
      });

      it('should accept password with exactly 8 characters', async () => {
        // Arrange
        const eightCharPassword: RegisterDTO = {
          email: 'test@example.com',
          password: 'pass1234',  // Exactly 8 characters
          name: 'Test User',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedPasswordValue');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedUser);

        // Act
        const result = await authService.register(eightCharPassword);

        // Assert
        expect(result).toBeDefined();
        expect(result.user).toBeDefined();
      });

      it('should throw ValidationError for empty email', async () => {
        // Arrange
        const emptyEmailData: RegisterDTO = {
          email: '',
          password: 'password123',
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(emptyEmailData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty password', async () => {
        // Arrange
        const emptyPasswordData: RegisterDTO = {
          email: 'test@example.com',
          password: '',
          name: 'Test User',
        };

        // Act & Assert
        await expect(authService.register(emptyPasswordData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for empty name', async () => {
        // Arrange
        const emptyNameData: RegisterDTO = {
          email: 'test@example.com',
          password: 'password123',
          name: '',
        };

        // Act & Assert
        await expect(authService.register(emptyNameData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should throw ValidationError for whitespace-only name', async () => {
        // Arrange
        const whitespaceNameData: RegisterDTO = {
          email: 'test@example.com',
          password: 'password123',
          name: '   ',
        };

        // Act & Assert
        await expect(authService.register(whitespaceNameData))
          .rejects
          .toThrow(ValidationError);
      });
    });

    describe('conflict errors', () => {
      it('should throw ConflictError when email already exists', async () => {
        // Arrange
        const existingUser: UserWithPassword = {
          id: 'existing-user-id',
          email: 'test@example.com',
          passwordHash: '$2b$10$existingHash',
          name: 'Existing User',
          role: 'user',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        // Use mockResolvedValue (persistent) since we make multiple assertions that each call register()
        mockUserRepository.findByEmail.mockResolvedValue(existingUser);

        // Act & Assert
        await expect(authService.register(validRegisterData))
          .rejects
          .toThrow(ConflictError);
        
        await expect(authService.register(validRegisterData))
          .rejects
          .toThrow(/email.*already registered/i);
        
        // Verify create was NOT called
        expect(mockUserRepository.create).not.toHaveBeenCalled();
      });

      it('should check for existing email (case-insensitive)', async () => {
        // Arrange
        const existingUser: UserWithPassword = {
          id: 'existing-user-id',
          email: 'test@example.com',
          passwordHash: '$2b$10$existingHash',
          name: 'Existing User',
          role: 'user',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        const uppercaseEmailData: RegisterDTO = {
          email: 'TEST@EXAMPLE.COM',
          password: 'password123',
          name: 'Test User',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(existingUser);

        // Act & Assert
        await expect(authService.register(uppercaseEmailData))
          .rejects
          .toThrow(ConflictError);
        
        // Verify findByEmail was called with lowercase email
        expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
      });
    });
  });

  /**
   * Login Method Tests
   * 
   * TDD Red Phase: These tests define the expected behavior of AuthService.login()
   * 
   * Requirements covered:
   * - 2.1: Return JWT token and user details on successful login
   * - 2.2: Reject invalid credentials without revealing which field was incorrect
   */
  describe('login', () => {
    const validLoginData: LoginDTO = {
      email: 'test@example.com',
      password: 'password123',
    };

    const mockExistingUser: UserWithPassword = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'test@example.com',
      passwordHash: '$2b$10$hashedPasswordValue',
      name: 'Test User',
      role: 'user',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mocktoken';

    describe('successful login', () => {
      it('should return JWT token and user details for valid credentials', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(true);
        mockGenerateToken.mockReturnValueOnce(mockJwtToken);

        // Act
        const result = await authService.login(validLoginData);

        // Assert
        expect(result).toBeDefined();
        expect(result.token).toBe(mockJwtToken);
        expect(result.user).toBeDefined();
        expect(result.user.id).toBe(mockExistingUser.id);
        expect(result.user.email).toBe(mockExistingUser.email);
        expect(result.user.name).toBe(mockExistingUser.name);
        expect(result.user.role).toBe(mockExistingUser.role);
        
        // Verify token was generated with correct user info
        expect(mockGenerateToken).toHaveBeenCalledWith({
          userId: mockExistingUser.id,
          role: mockExistingUser.role,
        });
      });

      it('should not include passwordHash in the user response', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(true);
        mockGenerateToken.mockReturnValueOnce(mockJwtToken);

        // Act
        const result = await authService.login(validLoginData);

        // Assert
        expect((result.user as unknown as { passwordHash?: string }).passwordHash).toBeUndefined();
        expect((result.user as unknown as { password?: string }).password).toBeUndefined();
      });

      it('should normalize email to lowercase before lookup', async () => {
        // Arrange
        const uppercaseEmailData: LoginDTO = {
          email: 'TEST@EXAMPLE.COM',
          password: 'password123',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(true);
        mockGenerateToken.mockReturnValueOnce(mockJwtToken);

        // Act
        await authService.login(uppercaseEmailData);

        // Assert
        expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
      });
    });

    describe('authentication errors', () => {
      it('should throw AuthenticationError for non-existent email', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(null); // User not found

        // Act & Assert
        await expect(authService.login(validLoginData))
          .rejects
          .toThrow(AuthenticationError);
        
        // Verify password verification was NOT called
        expect(mockVerifyPassword).not.toHaveBeenCalled();
      });

      it('should throw AuthenticationError for wrong password', async () => {
        // Arrange
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(false); // Wrong password

        // Act & Assert
        await expect(authService.login(validLoginData))
          .rejects
          .toThrow(AuthenticationError);
        
        // Verify password was checked
        expect(mockVerifyPassword).toHaveBeenCalledWith(
          validLoginData.password,
          mockExistingUser.passwordHash
        );
        
        // Verify token was NOT generated
        expect(mockGenerateToken).not.toHaveBeenCalled();
      });

      it('should throw AuthenticationError for empty email', async () => {
        // Arrange
        const emptyEmailData: LoginDTO = {
          email: '',
          password: 'password123',
        };

        // Act & Assert
        await expect(authService.login(emptyEmailData))
          .rejects
          .toThrow(AuthenticationError);
        
        // Verify repository was NOT called
        expect(mockUserRepository.findByEmail).not.toHaveBeenCalled();
      });

      it('should throw AuthenticationError for empty password', async () => {
        // Arrange
        const emptyPasswordData: LoginDTO = {
          email: 'test@example.com',
          password: '',
        };

        // Act & Assert
        await expect(authService.login(emptyPasswordData))
          .rejects
          .toThrow(AuthenticationError);
      });

      it('should not reveal whether email or password was wrong (generic error message)', async () => {
        // Test with non-existent email
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        
        let emailError: Error | undefined;
        try {
          await authService.login(validLoginData);
        } catch (e) {
          emailError = e as Error;
        }

        // Test with wrong password
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(false);
        
        let passwordError: Error | undefined;
        try {
          await authService.login(validLoginData);
        } catch (e) {
          passwordError = e as Error;
        }

        // Both errors should have the same generic message
        expect(emailError).toBeDefined();
        expect(passwordError).toBeDefined();
        expect(emailError!.message).toBe(passwordError!.message);
        
        // The message should NOT contain 'email' or 'password' specifically
        // to avoid revealing which field was wrong
        expect(emailError!.message.toLowerCase()).not.toMatch(/email.*(not found|doesn't exist|invalid)/i);
        expect(emailError!.message.toLowerCase()).not.toMatch(/password.*(wrong|incorrect|invalid)/i);
        
        // Should use generic credentials message
        expect(emailError!.message.toLowerCase()).toMatch(/invalid credentials/i);
      });
    });

    describe('input handling', () => {
      it('should trim whitespace from email before lookup', async () => {
        // Arrange
        const whitespaceEmailData: LoginDTO = {
          email: '  test@example.com  ',
          password: 'password123',
        };
        
        mockUserRepository.findByEmail.mockResolvedValueOnce(mockExistingUser);
        mockVerifyPassword.mockResolvedValueOnce(true);
        mockGenerateToken.mockReturnValueOnce(mockJwtToken);

        // Act
        await authService.login(whitespaceEmailData);

        // Assert
        expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('test@example.com');
      });
    });
  });

  /**
   * RegisterAdmin Method Tests
   * 
   * TDD Red Phase: These tests define the expected behavior of AuthService.registerAdmin()
   * 
   * Requirements covered:
   * - 3.1: Create admin user accounts when authenticated admin makes request
   * - 3.2: Reject non-admin admin registration attempts with ForbiddenError
   * - 3.3: Bootstrap admin registration when no admins exist (allow without authentication)
   */
  describe('registerAdmin', () => {
    const validRegisterData: RegisterDTO = {
      email: 'admin@example.com',
      password: 'adminpass123',
      name: 'Admin User',
    };

    const mockCreatedAdmin: User = {
      id: 'admin-123e4567-e89b-12d3-a456-426614174000',
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'admin',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    const mockExistingAdminUser: User = {
      id: 'existing-admin-id',
      email: 'existingadmin@example.com',
      name: 'Existing Admin',
      role: 'admin',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    const mockRegularUser: User = {
      id: 'regular-user-id',
      email: 'user@example.com',
      name: 'Regular User',
      role: 'user',
      createdAt: new Date('2024-01-01T00:00:00Z'),
      updatedAt: new Date('2024-01-01T00:00:00Z'),
    };

    describe('bootstrap admin (when no admins exist)', () => {
      it('should allow creating first admin without authentication (bootstrap)', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(0); // No admins exist
        mockUserRepository.findByEmail.mockResolvedValueOnce(null); // Email not taken
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedAdmin);

        // Act
        const result = await authService.registerAdmin(validRegisterData);

        // Assert
        expect(result).toBeDefined();
        expect(result.user).toBeDefined();
        expect(result.user.id).toBe(mockCreatedAdmin.id);
        expect(result.user.email).toBe(mockCreatedAdmin.email);
        expect(result.user.name).toBe(mockCreatedAdmin.name);
        expect(result.user.role).toBe('admin');
        
        // Verify countAdmins was called to check bootstrap condition
        expect(mockUserRepository.countAdmins).toHaveBeenCalled();
        
        // Verify user was created with admin role
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            role: 'admin',
          })
        );
      });

      it('should create admin user when no admins exist and no requesting user', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(0); // No admins exist
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedAdmin);

        // Act - No requestingUser provided (bootstrap scenario)
        const result = await authService.registerAdmin(validRegisterData, undefined);

        // Assert
        expect(result).toBeDefined();
        expect(result.user.role).toBe('admin');
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: validRegisterData.email.toLowerCase(),
            role: 'admin',
          })
        );
      });

      it('should validate email/password/name same as register', async () => {
        // Arrange - Invalid email
        const invalidEmailData: RegisterDTO = {
          email: 'invalid-email',
          password: 'adminpass123',
          name: 'Admin User',
        };
        mockUserRepository.countAdmins.mockResolvedValue(0);

        // Act & Assert - Invalid email
        await expect(authService.registerAdmin(invalidEmailData))
          .rejects
          .toThrow(ValidationError);

        // Arrange - Short password
        const shortPasswordData: RegisterDTO = {
          email: 'admin@example.com',
          password: 'short',
          name: 'Admin User',
        };

        // Act & Assert - Short password
        await expect(authService.registerAdmin(shortPasswordData))
          .rejects
          .toThrow(ValidationError);

        // Arrange - Empty name
        const emptyNameData: RegisterDTO = {
          email: 'admin@example.com',
          password: 'adminpass123',
          name: '',
        };

        // Act & Assert - Empty name
        await expect(authService.registerAdmin(emptyNameData))
          .rejects
          .toThrow(ValidationError);
      });

      it('should reject duplicate email even during bootstrap', async () => {
        // Arrange
        const existingUserWithPassword: UserWithPassword = {
          id: 'existing-user-id',
          email: 'admin@example.com',
          passwordHash: '$2b$10$existingHash',
          name: 'Existing User',
          role: 'user',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        
        mockUserRepository.countAdmins.mockResolvedValueOnce(0);
        mockUserRepository.findByEmail.mockResolvedValueOnce(existingUserWithPassword);

        // Act & Assert
        await expect(authService.registerAdmin(validRegisterData))
          .rejects
          .toThrow(ConflictError);
      });
    });

    describe('admin-only registration (when admins exist)', () => {
      it('should throw ForbiddenError when non-admin tries to create admin', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(1); // Admins exist
        mockUserRepository.findById.mockResolvedValueOnce(mockRegularUser); // Regular user requesting

        // Act & Assert - Regular user trying to create admin (pass userId, not full user)
        await expect(authService.registerAdmin(validRegisterData, mockRegularUser.id))
          .rejects
          .toThrow(ForbiddenError);
        
        // Verify create was NOT called
        expect(mockUserRepository.create).not.toHaveBeenCalled();
      });

      it('should throw ForbiddenError when no requesting user and admins exist', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(1); // Admins exist

        // Act & Assert - No requesting user, but admins already exist (not bootstrap)
        await expect(authService.registerAdmin(validRegisterData, undefined))
          .rejects
          .toThrow(ForbiddenError);
        
        // Verify create was NOT called
        expect(mockUserRepository.create).not.toHaveBeenCalled();
      });

      it('should allow admin to create another admin', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(1); // Admins exist
        mockUserRepository.findById.mockResolvedValueOnce(mockExistingAdminUser); // Admin requesting
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedAdmin);

        // Act - Admin user creating another admin (pass userId, not full user)
        const result = await authService.registerAdmin(validRegisterData, mockExistingAdminUser.id);

        // Assert
        expect(result).toBeDefined();
        expect(result.user).toBeDefined();
        expect(result.user.id).toBe(mockCreatedAdmin.id);
        expect(result.user.email).toBe(mockCreatedAdmin.email);
        expect(result.user.role).toBe('admin');
        
        // Verify user was created with admin role
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            role: 'admin',
          })
        );
      });

      it('should return new admin user without passwordHash', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(1);
        mockUserRepository.findById.mockResolvedValueOnce(mockExistingAdminUser); // Admin requesting
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedAdmin);

        // Act (pass userId, not full user)
        const result = await authService.registerAdmin(validRegisterData, mockExistingAdminUser.id);

        // Assert - Verify password is NOT in response
        expect((result.user as unknown as { password?: string }).password).toBeUndefined();
        expect((result.user as unknown as { passwordHash?: string }).passwordHash).toBeUndefined();
        
        // Verify all expected user fields are present
        expect(result.user.id).toBeDefined();
        expect(result.user.email).toBeDefined();
        expect(result.user.name).toBeDefined();
        expect(result.user.role).toBe('admin');
        expect(result.user.createdAt).toBeDefined();
        expect(result.user.updatedAt).toBeDefined();
      });
    });

    describe('input handling', () => {
      it('should normalize email to lowercase', async () => {
        // Arrange
        const dataWithUppercaseEmail: RegisterDTO = {
          email: 'ADMIN@EXAMPLE.COM',
          password: 'adminpass123',
          name: 'Admin User',
        };
        
        mockUserRepository.countAdmins.mockResolvedValueOnce(0);
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce({
          ...mockCreatedAdmin,
          email: 'admin@example.com',
        });

        // Act
        const result = await authService.registerAdmin(dataWithUppercaseEmail);

        // Assert
        expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('admin@example.com');
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'admin@example.com',
          })
        );
        expect(result.user.email).toBe('admin@example.com');
      });

      it('should trim whitespace from name and email', async () => {
        // Arrange
        const dataWithWhitespace: RegisterDTO = {
          email: '  admin@example.com  ',
          password: 'adminpass123',
          name: '  Admin User  ',
        };
        
        mockUserRepository.countAdmins.mockResolvedValueOnce(0);
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce({
          ...mockCreatedAdmin,
          name: 'Admin User',
          email: 'admin@example.com',
        });

        // Act
        const result = await authService.registerAdmin(dataWithWhitespace);

        // Assert
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'admin@example.com',
            name: 'Admin User',
          })
        );
        expect(result.user.name).toBe('Admin User');
        expect(result.user.email).toBe('admin@example.com');
      });

      it('should hash the password before storing', async () => {
        // Arrange
        mockUserRepository.countAdmins.mockResolvedValueOnce(0);
        mockUserRepository.findByEmail.mockResolvedValueOnce(null);
        mockHashPassword.mockResolvedValueOnce('$2b$10$hashedAdminPassword');
        mockUserRepository.create.mockResolvedValueOnce(mockCreatedAdmin);

        // Act
        await authService.registerAdmin(validRegisterData);

        // Assert
        expect(mockHashPassword).toHaveBeenCalledTimes(1);
        expect(mockHashPassword).toHaveBeenCalledWith(validRegisterData.password);
        expect(mockUserRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            passwordHash: '$2b$10$hashedAdminPassword',
          })
        );
      });
    });
  });
});
