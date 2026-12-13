import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

/**
 * Database configuration options
 */
interface DatabaseConfig {
  connectionString?: string;
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
  ssl?: boolean | { rejectUnauthorized: boolean };
}

/**
 * Parses DATABASE_URL or constructs connection config from individual env vars
 */
function getDatabaseConfig(): DatabaseConfig {
  const connectionString = process.env.DATABASE_URL;

  if (connectionString) {
    // Check if it's a cloud database (Neon, Supabase, etc.)
    const isCloudDb = connectionString.includes('neon.tech') || 
                      connectionString.includes('supabase') ||
                      connectionString.includes('sslmode=require');
    
    const config: DatabaseConfig = {
      connectionString,
      max: parseInt(process.env.DB_POOL_MAX || '10', 10),
      idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
      connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000', 10),
    };
    
    // For cloud databases, we need to configure SSL
    if (isCloudDb) {
      config.ssl = { rejectUnauthorized: false };
    }
    
    return config;
  }

  // Fallback to individual environment variables
  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'event_booking',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    max: parseInt(process.env.DB_POOL_MAX || '10', 10),
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000', 10),
  };
}

// Singleton pool instance
let pool: Pool | null = null;

/**
 * Initializes and returns the database connection pool.
 */
export function getPool(): Pool {
  if (!pool) {
    const config = getDatabaseConfig();
    pool = new Pool(config);

    pool.on('error', (err: Error) => {
      console.error('Unexpected database pool error:', err);
    });

    pool.on('connect', () => {
      if (process.env.NODE_ENV !== 'production') {
        console.log('Database client connected');
      }
    });
  }

  return pool;
}

/**
 * Executes a SQL query with parameterized inputs.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const dbPool = getPool();
  const start = Date.now();

  try {
    const result = await dbPool.query<T>(text, params);
    
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'production' && duration > 100) {
      console.log('Slow query detected:', { text, duration: duration + 'ms', rows: result.rowCount });
    }

    return result;
  } catch (error) {
    console.error('Database query error:', { text, error });
    throw error;
  }
}

/**
 * Gets a client from the pool for transaction handling.
 */
export async function getClient(): Promise<PoolClient> {
  const dbPool = getPool();
  return dbPool.connect();
}

/**
 * Executes a function within a database transaction.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getClient();

  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Performs a health check on the database connection.
 */
export async function checkHealth(): Promise<{
  isHealthy: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const start = Date.now();

  try {
    await query('SELECT 1');
    return {
      isHealthy: true,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      isHealthy: false,
      latencyMs: Date.now() - start,
      error: error instanceof Error ? error.message : 'Unknown database error',
    };
  }
}

/**
 * Closes all pool connections gracefully.
 */
export async function end(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('Database pool closed');
  }
}

/**
 * Resets the pool (useful for testing).
 */
export async function resetPool(): Promise<void> {
  await end();
}

export type { PoolClient, QueryResult, QueryResultRow };
