/**
 * Centralized Configuration Module
 * 
 * Loads and validates all environment variables, providing typed configuration
 * objects for the application. Configuration is loaded once at startup and
 * validated to ensure all required variables are present.
 */

// Define configuration interfaces
interface ServerConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  isProduction: boolean;
  isDevelopment: boolean;
  isTest: boolean;
}

interface DatabaseConfig {
  connectionString: string | undefined;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  poolMax: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
}

interface JwtConfig {
  secret: string;
  expiresIn: string;
}

interface CorsConfig {
  origin: string | string[];
  credentials: boolean;
}

interface Config {
  server: ServerConfig;
  database: DatabaseConfig;
  jwt: JwtConfig;
  cors: CorsConfig;
}

/**
 * Validation error thrown when required environment variables are missing
 */
class ConfigValidationError extends Error {
  constructor(public missingVariables: string[]) {
    super(`Missing required environment variables: ${missingVariables.join(', ')}`);
    this.name = 'ConfigValidationError';
  }
}

/**
 * Gets an environment variable value or returns a default
 */
function getEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

/**
 * Gets a required environment variable or adds it to the missing list
 */
function getRequiredEnv(key: string, missingVars: string[]): string {
  const value = process.env[key];
  if (!value) {
    missingVars.push(key);
    return '';
  }
  return value;
}

/**
 * Parses a numeric environment variable
 */
function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Validates NODE_ENV is a valid value
 */
function validateNodeEnv(value: string): 'development' | 'production' | 'test' {
  const validEnvs = ['development', 'production', 'test'];
  if (!validEnvs.includes(value)) {
    console.warn(`Invalid NODE_ENV "${value}", defaulting to "development"`);
    return 'development';
  }
  return value as 'development' | 'production' | 'test';
}

/**
 * Parses CORS_ORIGIN which can be a single origin or comma-separated list
 */
function parseCorsOrigin(value: string): string | string[] {
  if (value.includes(',')) {
    return value.split(',').map((origin) => origin.trim());
  }
  return value;
}

/**
 * Validates all required environment variables are present
 */
function validateRequired(missingVars: string[]): void {
  if (missingVars.length > 0) {
    throw new ConfigValidationError(missingVars);
  }
}

/**
 * Loads and validates all configuration from environment variables.
 * Should be called after dotenv.config() has been executed.
 * 
 * @throws ConfigValidationError if required variables are missing
 */
function loadConfig(): Config {
  const missingVars: string[] = [];
  const nodeEnv = validateNodeEnv(getEnv('NODE_ENV', 'development'));
  const isTest = nodeEnv === 'test';

  // JWT_SECRET is required in production, optional in test
  let jwtSecret: string;
  if (isTest) {
    jwtSecret = getEnv('JWT_SECRET', 'test-secret-key');
  } else {
    jwtSecret = getRequiredEnv('JWT_SECRET', missingVars);
  }

  // DATABASE_URL is required unless we have individual DB config or in test mode
  const databaseUrl = process.env.DATABASE_URL;
  const hasIndividualDbConfig = process.env.DB_HOST || process.env.DB_NAME;
  
  if (!databaseUrl && !hasIndividualDbConfig && !isTest) {
    missingVars.push('DATABASE_URL (or DB_HOST, DB_NAME, etc.)');
  }

  // Validate required variables
  validateRequired(missingVars);

  const config: Config = {
    server: {
      nodeEnv,
      port: getEnvNumber('PORT', 3000),
      isProduction: nodeEnv === 'production',
      isDevelopment: nodeEnv === 'development',
      isTest,
    },
    database: {
      connectionString: databaseUrl,
      host: getEnv('DB_HOST', 'localhost'),
      port: getEnvNumber('DB_PORT', 5432),
      database: getEnv('DB_NAME', 'event_booking'),
      user: getEnv('DB_USER', 'postgres'),
      password: getEnv('DB_PASSWORD', ''),
      poolMax: getEnvNumber('DB_POOL_MAX', 10),
      idleTimeoutMillis: getEnvNumber('DB_IDLE_TIMEOUT', 30000),
      connectionTimeoutMillis: getEnvNumber('DB_CONNECTION_TIMEOUT', 5000),
    },
    jwt: {
      secret: jwtSecret,
      expiresIn: getEnv('JWT_EXPIRES_IN', '24h'),
    },
    cors: {
      origin: parseCorsOrigin(getEnv('CORS_ORIGIN', 'http://localhost:5173')),
      credentials: true,
    },
  };

  // Log configuration in development (without sensitive data)
  if (config.server.isDevelopment) {
    console.log('📋 Configuration loaded:', {
      nodeEnv: config.server.nodeEnv,
      port: config.server.port,
      database: config.database.connectionString 
        ? '(using connection string)' 
        : `${config.database.host}:${config.database.port}/${config.database.database}`,
      jwtExpiresIn: config.jwt.expiresIn,
      corsOrigin: config.cors.origin,
    });
  }

  return config;
}

// Lazy-loaded singleton configuration
let cachedConfig: Config | null = null;

/**
 * Gets the application configuration.
 * Configuration is loaded once and cached for subsequent calls.
 * 
 * @returns The validated configuration object
 * @throws ConfigValidationError if required variables are missing
 * 
 * @example
 * import { getConfig } from './config';
 * 
 * const config = getConfig();
 * console.log(`Server running on port ${config.server.port}`);
 */
export function getConfig(): Config {
  if (!cachedConfig) {
    cachedConfig = loadConfig();
  }
  return cachedConfig;
}

/**
 * Resets the cached configuration.
 * Useful for testing when environment variables change.
 */
export function resetConfig(): void {
  cachedConfig = null;
}

/**
 * Validates configuration without caching.
 * Useful for checking configuration in scripts or tests.
 * 
 * @returns True if configuration is valid
 * @throws ConfigValidationError if required variables are missing
 */
export function validateConfig(): boolean {
  loadConfig();
  return true;
}

// Export types for use in other modules
export type { Config, ServerConfig, DatabaseConfig, JwtConfig, CorsConfig };
export { ConfigValidationError };

// Export individual config accessors for convenience
export const config = {
  get server(): ServerConfig {
    return getConfig().server;
  },
  get database(): DatabaseConfig {
    return getConfig().database;
  },
  get jwt(): JwtConfig {
    return getConfig().jwt;
  },
  get cors(): CorsConfig {
    return getConfig().cors;
  },
};
