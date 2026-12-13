/**
 * Configuration Module Tests
 */

import { getConfig, resetConfig, validateConfig, ConfigValidationError, config } from './index';

describe('Configuration Module', () => {
  // Store original env values
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // Reset config cache before each test
    resetConfig();
  });

  afterEach(() => {
    // Restore original environment after each test
    process.env = { ...originalEnv };
    resetConfig();
  });

  describe('getConfig', () => {
    it('should load configuration with default values in test environment', () => {
      process.env.NODE_ENV = 'test';
      
      const cfg = getConfig();
      
      expect(cfg.server.nodeEnv).toBe('test');
      expect(cfg.server.isTest).toBe(true);
      expect(cfg.server.port).toBe(3000);
    });

    it('should return cached configuration on subsequent calls', () => {
      process.env.NODE_ENV = 'test';
      
      const cfg1 = getConfig();
      const cfg2 = getConfig();
      
      expect(cfg1).toBe(cfg2); // Same reference
    });

    it('should use custom PORT when provided', () => {
      process.env.NODE_ENV = 'test';
      process.env.PORT = '4000';
      
      const cfg = getConfig();
      
      expect(cfg.server.port).toBe(4000);
    });

    it('should use custom JWT settings when provided', () => {
      process.env.NODE_ENV = 'test';
      process.env.JWT_SECRET = 'my-custom-secret';
      process.env.JWT_EXPIRES_IN = '7d';
      
      const cfg = getConfig();
      
      expect(cfg.jwt.secret).toBe('my-custom-secret');
      expect(cfg.jwt.expiresIn).toBe('7d');
    });

    it('should use default JWT secret in test environment', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.JWT_SECRET;
      
      const cfg = getConfig();
      
      expect(cfg.jwt.secret).toBe('test-secret-key');
    });

    it('should parse single CORS origin', () => {
      process.env.NODE_ENV = 'test';
      process.env.CORS_ORIGIN = 'https://example.com';
      
      const cfg = getConfig();
      
      expect(cfg.cors.origin).toBe('https://example.com');
    });

    it('should parse multiple CORS origins', () => {
      process.env.NODE_ENV = 'test';
      process.env.CORS_ORIGIN = 'https://example.com, https://app.example.com';
      
      const cfg = getConfig();
      
      expect(cfg.cors.origin).toEqual(['https://example.com', 'https://app.example.com']);
    });

    it('should use default CORS origin when not provided', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.CORS_ORIGIN;
      
      const cfg = getConfig();
      
      expect(cfg.cors.origin).toBe('http://localhost:5173');
    });
  });

  describe('validateConfig', () => {
    it('should return true when configuration is valid', () => {
      process.env.NODE_ENV = 'test';
      
      expect(validateConfig()).toBe(true);
    });

    it('should throw ConfigValidationError when JWT_SECRET is missing in production', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      delete process.env.DATABASE_URL;
      delete process.env.DB_HOST;
      
      expect(() => validateConfig()).toThrow(ConfigValidationError);
    });
  });

  describe('resetConfig', () => {
    it('should clear cached configuration', () => {
      process.env.NODE_ENV = 'test';
      process.env.PORT = '3000';
      
      const cfg1 = getConfig();
      expect(cfg1.server.port).toBe(3000);
      
      resetConfig();
      process.env.PORT = '5000';
      
      const cfg2 = getConfig();
      expect(cfg2.server.port).toBe(5000);
      expect(cfg1).not.toBe(cfg2); // Different reference after reset
    });
  });

  describe('config accessor', () => {
    it('should provide access to server config', () => {
      process.env.NODE_ENV = 'test';
      
      expect(config.server.nodeEnv).toBe('test');
    });

    it('should provide access to database config', () => {
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_URL = 'postgresql://localhost/test_db';
      
      expect(config.database.connectionString).toBe('postgresql://localhost/test_db');
    });

    it('should provide access to jwt config', () => {
      process.env.NODE_ENV = 'test';
      process.env.JWT_SECRET = 'test-secret';
      
      expect(config.jwt.secret).toBe('test-secret');
    });

    it('should provide access to cors config', () => {
      process.env.NODE_ENV = 'test';
      
      expect(config.cors.credentials).toBe(true);
    });
  });

  describe('database configuration', () => {
    it('should use DATABASE_URL when provided', () => {
      process.env.NODE_ENV = 'test';
      process.env.DATABASE_URL = 'postgresql://user:pass@host:5432/mydb';
      
      const cfg = getConfig();
      
      expect(cfg.database.connectionString).toBe('postgresql://user:pass@host:5432/mydb');
    });

    it('should use individual DB config when DATABASE_URL not provided', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.DATABASE_URL;
      process.env.DB_HOST = 'db.example.com';
      process.env.DB_PORT = '5433';
      process.env.DB_NAME = 'custom_db';
      process.env.DB_USER = 'custom_user';
      process.env.DB_PASSWORD = 'secret';
      
      const cfg = getConfig();
      
      expect(cfg.database.host).toBe('db.example.com');
      expect(cfg.database.port).toBe(5433);
      expect(cfg.database.database).toBe('custom_db');
      expect(cfg.database.user).toBe('custom_user');
      expect(cfg.database.password).toBe('secret');
    });

    it('should use default database pool settings', () => {
      process.env.NODE_ENV = 'test';
      
      const cfg = getConfig();
      
      expect(cfg.database.poolMax).toBe(10);
      expect(cfg.database.idleTimeoutMillis).toBe(30000);
      expect(cfg.database.connectionTimeoutMillis).toBe(5000);
    });

    it('should use custom database pool settings when provided', () => {
      process.env.NODE_ENV = 'test';
      process.env.DB_POOL_MAX = '20';
      process.env.DB_IDLE_TIMEOUT = '60000';
      process.env.DB_CONNECTION_TIMEOUT = '10000';
      
      const cfg = getConfig();
      
      expect(cfg.database.poolMax).toBe(20);
      expect(cfg.database.idleTimeoutMillis).toBe(60000);
      expect(cfg.database.connectionTimeoutMillis).toBe(10000);
    });
  });

  describe('server configuration flags', () => {
    it('should set isProduction flag correctly', () => {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'prod-secret';
      process.env.DATABASE_URL = 'postgresql://localhost/db';
      
      const cfg = getConfig();
      
      expect(cfg.server.isProduction).toBe(true);
      expect(cfg.server.isDevelopment).toBe(false);
      expect(cfg.server.isTest).toBe(false);
    });

    it('should set isDevelopment flag correctly', () => {
      process.env.NODE_ENV = 'development';
      process.env.JWT_SECRET = 'dev-secret';
      process.env.DATABASE_URL = 'postgresql://localhost/db';
      
      const cfg = getConfig();
      
      expect(cfg.server.isProduction).toBe(false);
      expect(cfg.server.isDevelopment).toBe(true);
      expect(cfg.server.isTest).toBe(false);
    });

    it('should default to development for invalid NODE_ENV', () => {
      process.env.NODE_ENV = 'invalid';
      process.env.JWT_SECRET = 'secret';
      process.env.DATABASE_URL = 'postgresql://localhost/db';
      
      const cfg = getConfig();
      
      expect(cfg.server.nodeEnv).toBe('development');
      expect(cfg.server.isDevelopment).toBe(true);
    });
  });
});
