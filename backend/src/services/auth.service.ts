/**
 * AuthService
 * 
 * This service handles authentication business logic including user registration,
 * login, and admin registration.
 * 
 * Requirements covered:
 * - 1.1: Create new user account and return success response with user details
 * - 1.2: Reject duplicate email registration with clear error
 * - 1.3: Reject invalid email format with validation error
 * - 1.4: Reject password shorter than 8 characters with validation error
 * - 1.5: Store passwords using secure hashing (bcrypt)
 * - 2.1: Return JWT token and user details on successful login
 * - 2.2: Reject invalid credentials without revealing which field was incorrect
 * - 3.1: Create admin user accounts
 * - 3.2: Reject non-admin admin registration attempts
 * - 3.3: Bootstrap admin registration when no admins exist
 */

import type { UserResponse, RegisterDTO, LoginDTO, AuthResponse } from '../models';
import type { UserRepository } from '../repositories/user.repository';
import { hashPassword, verifyPassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { ValidationError, ConflictError, AuthenticationError, ForbiddenError } from '../middleware/errors';

/** Minimum password length required for registration */
const MIN_PASSWORD_LENGTH = 8;

/**
 * Validates email format
 * Checks for @ symbol and presence of domain
 * 
 * @param email - The email to validate
 * @returns boolean - True if email format is valid
 */
function isValidEmail(email: string): boolean {
  if (!email || email.length === 0) {
    return false;
  }
  
  // Check for @ symbol
  const atIndex = email.indexOf('@');
  if (atIndex === -1) {
    return false;
  }
  
  // Check that there's something before @
  const localPart = email.substring(0, atIndex);
  if (localPart.length === 0) {
    return false;
  }
  
  // Check for domain after @
  const domainPart = email.substring(atIndex + 1);
  if (domainPart.length === 0) {
    return false;
  }
  
  // Check domain has at least one character (basic validation)
  // More sophisticated validation can use regex but this covers requirements
  return true;
}

/**
 * AuthService handles all authentication-related business logic.
 * It uses dependency injection for the UserRepository to allow testing.
 */
export class AuthService {
  private userRepository: UserRepository;

  constructor(userRepository: UserRepository) {
    this.userRepository = userRepository;
  }

  /**
   * Registers a new user account.
   * 
   * @param data - Registration data (email, password, name)
   * @returns Promise<UserResponse> - The created user without password
   * @throws ValidationError - For invalid email format or short password
   * @throws ConflictError - If email already exists
   */
  async register(data: RegisterDTO): Promise<UserResponse> {
    // 1. Normalize and trim input
    const email = data.email.trim().toLowerCase();
    const name = data.name.trim();
    const password = data.password;

    // 2. Validate email format
    if (!isValidEmail(email)) {
      throw new ValidationError('Invalid email format');
    }

    // 3. Validate password length (min 8 chars)
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }

    // 4. Validate name is not empty
    if (!name || name.length === 0) {
      throw new ValidationError('Name is required');
    }

    // 5. Check for existing user (throw ConflictError if exists)
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('Email is already registered');
    }

    // 6. Hash password
    const passwordHash = await hashPassword(password);

    // 7. Create user via userRepository
    const createdUser = await this.userRepository.create({
      email,
      passwordHash,
      name,
      role: 'user',
    });

    // 8. Return UserResponse (without passwordHash)
    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name,
        role: createdUser.role,
        createdAt: createdUser.createdAt,
        updatedAt: createdUser.updatedAt,
      },
    };
  }

  /**
   * Authenticates a user and returns a JWT token.
   * 
   * @param data - Login credentials (email, password)
   * @returns Promise<AuthResponse> - JWT token and user details
   * @throws AuthenticationError - For invalid credentials (generic message)
   */
  async login(data: LoginDTO): Promise<AuthResponse> {
    // 1. Normalize email (lowercase, trim)
    const email = data.email?.trim().toLowerCase() || '';
    const password = data.password || '';

    // 2. Validate email/password not empty - throw AuthenticationError (NOT ValidationError)
    // This is a security requirement: don't reveal which field is missing
    if (!email || email.length === 0) {
      throw new AuthenticationError('Invalid credentials');
    }
    
    if (!password || password.length === 0) {
      throw new AuthenticationError('Invalid credentials');
    }

    // 3. Find user by email
    const user = await this.userRepository.findByEmail(email);
    
    // 4. If user not found, throw generic AuthenticationError
    // Don't reveal that the email doesn't exist
    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    // 5. Verify password
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    
    // If password wrong, throw generic AuthenticationError
    // Don't reveal that it was specifically the password that was wrong
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid credentials');
    }

    // 6. Generate JWT token with userId and role
    const token = generateToken({
      userId: user.id,
      role: user.role,
    });

    // 7. Return { token, user } (without passwordHash)
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }

  /**
   * Registers a new admin user.
   * Allows bootstrap admin when no admins exist.
   * 
   * @param data - Registration data (email, password, name)
   * @param requestingUserId - The ID of the user making the request (optional for bootstrap)
   * @returns Promise<UserResponse> - The created admin user
   * @throws ValidationError - For invalid input
   * @throws ConflictError - If email already exists
   * @throws ForbiddenError - If non-admin tries to create admin
   */
  async registerAdmin(data: RegisterDTO, requestingUserId?: string): Promise<UserResponse> {
    // 1. Count existing admins to check bootstrap condition
    const adminCount = await this.userRepository.countAdmins();

    // 2. If admins exist, check authorization
    if (adminCount > 0) {
      // Fetch the requesting user if userId provided
      let requestingUser = null;
      if (requestingUserId) {
        requestingUser = await this.userRepository.findById(requestingUserId);
      }
      
      // If no requesting user OR user is not admin, reject
      if (!requestingUser || requestingUser.role !== 'admin') {
        throw new ForbiddenError('Only admins can create admin accounts');
      }
    }
    // 3. If NO admins exist -> allow bootstrap (no auth required)
    // (Implicit: we continue with admin creation)

    // 4. Apply same validation as register (email, password, name)
    // Normalize and trim input
    const email = data.email.trim().toLowerCase();
    const name = data.name.trim();
    const password = data.password;

    // Validate email format
    if (!isValidEmail(email)) {
      throw new ValidationError('Invalid email format');
    }

    // Validate password length (min 8 chars)
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }

    // Validate name is not empty
    if (!name || name.length === 0) {
      throw new ValidationError('Name is required');
    }

    // 5. Check for existing user (throw ConflictError if exists)
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('Email is already registered');
    }

    // 6. Hash password
    const passwordHash = await hashPassword(password);

    // 7. Create user with role='admin'
    const createdUser = await this.userRepository.create({
      email,
      passwordHash,
      name,
      role: 'admin',
    });

    // 8. Return UserResponse (without passwordHash)
    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        name: createdUser.name,
        role: createdUser.role,
        createdAt: createdUser.createdAt,
        updatedAt: createdUser.updatedAt,
      },
    };
  }
}
