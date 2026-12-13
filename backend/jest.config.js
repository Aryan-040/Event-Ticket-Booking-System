/**
 * Jest Configuration for Event Ticket Booking System Backend
 * 
 * This configuration provides full TypeScript support via ts-jest,
 * path alias mapping matching tsconfig.json, and coverage thresholds.
 */

/** @type {import('jest').Config} */
module.exports = {
  // Use ts-jest preset for TypeScript support
  preset: 'ts-jest',

  // Test environment for Node.js backend
  testEnvironment: 'node',

  // Root directory for tests
  roots: ['<rootDir>/src', '<rootDir>/tests'],

  // Test file patterns
  testMatch: [
    '**/*.test.ts',
    '**/*.spec.ts'
  ],

  // Files to ignore during testing
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/'
  ],

  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],

  // Path alias mapping (matches tsconfig.json paths)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@controllers/(.*)$': '<rootDir>/src/controllers/$1',
    '^@middleware/(.*)$': '<rootDir>/src/middleware/$1',
    '^@models/(.*)$': '<rootDir>/src/models/$1',
    '^@repositories/(.*)$': '<rootDir>/src/repositories/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@routes/(.*)$': '<rootDir>/src/routes/$1'
  },

  // Setup files to run before each test file
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],

  // TypeScript transformation configuration
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        // Use the project's tsconfig for type checking
        tsconfig: 'tsconfig.json'
      }
    ]
  },

  // Coverage configuration
  collectCoverageFrom: [
    'src/**/*.ts',
    // Exclude configuration files
    '!src/config/**/*.ts',
    // Exclude server entry point
    '!src/server.ts',
    // Exclude type definitions
    '!src/**/*.d.ts',
    // Exclude index barrel files
    '!src/**/index.ts'
  ],

  // Coverage output directory
  coverageDirectory: '<rootDir>/coverage',

  // Coverage reporters
  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  // Coverage thresholds (aim for 80% as per requirements)
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  // Clear mocks between tests
  clearMocks: true,

  // Restore mocks after each test
  restoreMocks: true,

  // Verbose output
  verbose: true,

  // Test timeout (10 seconds for integration tests)
  testTimeout: 10000,

  // Force exit after tests complete (useful for integration tests with open handles)
  forceExit: true,

  // Detect open handles that prevent Jest from exiting
  detectOpenHandles: true
};
