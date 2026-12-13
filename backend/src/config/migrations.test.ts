/**
 * Tests for the Migration Runner Module
 *
 * These tests cover the migration utility functions that don't require
 * an actual database connection.
 */

import * as fs from 'fs';
import * as path from 'path';
import { generateMigrationTimestamp, createMigrationFile } from './migrations';

// Mock fs module for file operations
jest.mock('fs');

describe('Migration Runner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateMigrationTimestamp', () => {
    it('should generate a 14-character timestamp string', () => {
      const timestamp = generateMigrationTimestamp();
      
      expect(timestamp).toHaveLength(14);
      expect(/^\d{14}$/.test(timestamp)).toBe(true);
    });

    it('should generate timestamps in YYYYMMDDHHmmss format', () => {
      const timestamp = generateMigrationTimestamp();
      
      const year = parseInt(timestamp.slice(0, 4), 10);
      const month = parseInt(timestamp.slice(4, 6), 10);
      const day = parseInt(timestamp.slice(6, 8), 10);
      const hour = parseInt(timestamp.slice(8, 10), 10);
      const minute = parseInt(timestamp.slice(10, 12), 10);
      const second = parseInt(timestamp.slice(12, 14), 10);
      
      // Validate ranges
      expect(year).toBeGreaterThanOrEqual(2024);
      expect(year).toBeLessThanOrEqual(2100);
      expect(month).toBeGreaterThanOrEqual(1);
      expect(month).toBeLessThanOrEqual(12);
      expect(day).toBeGreaterThanOrEqual(1);
      expect(day).toBeLessThanOrEqual(31);
      expect(hour).toBeGreaterThanOrEqual(0);
      expect(hour).toBeLessThanOrEqual(23);
      expect(minute).toBeGreaterThanOrEqual(0);
      expect(minute).toBeLessThanOrEqual(59);
      expect(second).toBeGreaterThanOrEqual(0);
      expect(second).toBeLessThanOrEqual(59);
    });

    it('should generate unique timestamps when called at different times', async () => {
      const timestamp1 = generateMigrationTimestamp();
      
      // Wait a bit to ensure different second
      await new Promise((resolve) => setTimeout(resolve, 1100));
      
      const timestamp2 = generateMigrationTimestamp();
      
      expect(timestamp1).not.toBe(timestamp2);
    });
  });

  describe('createMigrationFile', () => {
    const mockMigrationsDir = '/test/migrations';

    beforeEach(() => {
      // Reset all mocks before each test
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.mkdirSync as jest.Mock).mockImplementation(() => undefined);
      (fs.writeFileSync as jest.Mock).mockImplementation(() => undefined);
    });

    it('should create migrations directory if it does not exist', () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);
      
      createMigrationFile('create_users_table', mockMigrationsDir);
      
      expect(fs.mkdirSync).toHaveBeenCalledWith(mockMigrationsDir, { recursive: true });
    });

    it('should not create directory if it already exists', () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      
      createMigrationFile('create_users_table', mockMigrationsDir);
      
      expect(fs.mkdirSync).not.toHaveBeenCalled();
    });

    it('should create a file with correct naming convention', () => {
      createMigrationFile('create_users_table', mockMigrationsDir);
      
      expect(fs.writeFileSync).toHaveBeenCalledTimes(1);
      
      const [filePath] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      const filename = path.basename(filePath);
      
      // Should match timestamp_description.ts format
      expect(filename).toMatch(/^\d{14}_create_users_table\.ts$/);
    });

    it('should sanitize description in filename', () => {
      createMigrationFile('Add Index To Events!', mockMigrationsDir);
      
      const [filePath] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      const filename = path.basename(filePath);
      
      // Should convert to lowercase and replace special chars with underscores
      expect(filename).toMatch(/^\d{14}_add_index_to_events_\.ts$/);
    });

    it('should include migration template content', () => {
      createMigrationFile('create_events_table', mockMigrationsDir);
      
      const [, content] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      
      // Check template contains required exports
      expect(content).toContain("import { PoolClient } from 'pg'");
      expect(content).toContain('export const name');
      expect(content).toContain('export async function up');
      expect(content).toContain('export async function down');
      expect(content).toContain('create_events_table');
    });

    it('should return the full path to the created file', () => {
      const result = createMigrationFile('create_bookings_table', mockMigrationsDir);
      
      // Handle both Windows and Unix path separators
      const normalizedResult = result.replace(/\\/g, '/');
      expect(normalizedResult).toMatch(/\/test\/migrations\/\d{14}_create_bookings_table\.ts$/);
    });

    it('should use default migrations directory when not provided', () => {
      // Need to handle the case when migrationsDir is not provided
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      
      createMigrationFile('test_migration');
      
      expect(fs.writeFileSync).toHaveBeenCalled();
      const [filePath] = (fs.writeFileSync as jest.Mock).mock.calls[0];
      
      // Should use current working directory + migrations
      expect(filePath).toContain('migrations');
    });
  });
});

describe('Migration File Interface', () => {
  it('should enforce correct migration structure through TypeScript', () => {
    // This test verifies the Migration interface is correctly structured
    // The actual interface testing is done through TypeScript compilation
    
    const mockMigration = {
      name: 'test_migration',
      up: async () => {},
      down: async () => {},
    };
    
    expect(mockMigration.name).toBe('test_migration');
    expect(typeof mockMigration.up).toBe('function');
    expect(typeof mockMigration.down).toBe('function');
  });
});
