/**
 * Database Migration Runner
 *
 * Manages database schema migrations with:
 * - Tracking of applied migrations in schema_migrations table
 * - Sequential execution (by timestamp in filename)
 * - Support for up/down migrations
 * - Idempotent execution (skips already applied migrations)
 *
 * Migration file naming convention: {timestamp}_{description}.ts
 * Example: 20240101000000_create_users_table.ts
 */

import { PoolClient, QueryResultRow } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { withTransaction, query } from './database';

/**
 * Migration interface that all migration files must implement
 */
export interface Migration {
  /** Migration description */
  name: string;
  /** SQL or function to apply the migration */
  up: (client: PoolClient) => Promise<void>;
  /** SQL or function to rollback the migration */
  down: (client: PoolClient) => Promise<void>;
}

/**
 * Schema migrations table record
 */
interface MigrationRecord extends QueryResultRow {
  id: number;
  name: string;
  applied_at: Date;
}

/**
 * Migration file info parsed from filename
 */
interface MigrationFileInfo {
  filename: string;
  timestamp: string;
  description: string;
  fullPath: string;
}

/**
 * Result of a migration run
 */
export interface MigrationRunResult {
  applied: string[];
  skipped: string[];
  errors: Array<{ migration: string; error: string }>;
}

/**
 * Creates the schema_migrations table if it doesn't exist.
 * This table tracks which migrations have been applied.
 */
async function ensureMigrationsTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

/**
 * Gets list of migrations that have already been applied
 */
async function getAppliedMigrations(): Promise<string[]> {
  const result = await query<MigrationRecord>(
    'SELECT name FROM schema_migrations ORDER BY name ASC'
  );
  return result.rows.map((row) => row.name);
}

/**
 * Records a migration as applied
 */
async function recordMigration(client: PoolClient, name: string): Promise<void> {
  await client.query(
    'INSERT INTO schema_migrations (name) VALUES ($1)',
    [name]
  );
}

/**
 * Removes a migration from the applied list (for rollback)
 */
async function removeMigrationRecord(client: PoolClient, name: string): Promise<void> {
  await client.query(
    'DELETE FROM schema_migrations WHERE name = $1',
    [name]
  );
}

/**
 * Parses migration filename to extract timestamp and description
 * Expected format: {timestamp}_{description}.ts
 * Example: 20240101000000_create_users_table.ts
 */
function parseMigrationFilename(filename: string): MigrationFileInfo | null {
  // Match timestamp (14 digits) followed by underscore and description
  const match = filename.match(/^(\d{14})_(.+)\.(ts|js)$/);
  if (!match || !match[1] || !match[2]) {
    return null;
  }

  return {
    filename,
    timestamp: match[1],
    description: match[2],
    fullPath: '', // Will be set by getMigrationFiles
  };
}

/**
 * Gets all migration files from the migrations directory, sorted by timestamp
 */
function getMigrationFiles(migrationsDir: string): MigrationFileInfo[] {
  if (!fs.existsSync(migrationsDir)) {
    console.warn(`Migrations directory does not exist: ${migrationsDir}`);
    return [];
  }

  const files = fs.readdirSync(migrationsDir);
  const migrationFiles: MigrationFileInfo[] = [];

  for (const file of files) {
    // Skip non-migration files
    if (file === '.gitkeep' || file.startsWith('.')) {
      continue;
    }

    const info = parseMigrationFilename(file);
    if (info) {
      info.fullPath = path.join(migrationsDir, file);
      migrationFiles.push(info);
    } else {
      console.warn(`Invalid migration filename format: ${file}`);
    }
  }

  // Sort by timestamp (ascending)
  return migrationFiles.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

/**
 * Loads a migration module from file
 */
async function loadMigration(filePath: string): Promise<Migration> {
  // Use require for CommonJS compatibility in ts-node
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const module = require(filePath);
  
  // Support both default export and named exports
  const migration = module.default || module;
  
  if (!migration.up || typeof migration.up !== 'function') {
    throw new Error(`Migration at ${filePath} must export an 'up' function`);
  }
  if (!migration.down || typeof migration.down !== 'function') {
    throw new Error(`Migration at ${filePath} must export a 'down' function`);
  }

  return migration as Migration;
}

/**
 * Runs all pending migrations.
 * Migrations are executed in order by timestamp.
 * Already applied migrations are skipped.
 *
 * @param migrationsDir - Path to migrations directory (default: ./migrations)
 * @returns Object containing applied, skipped, and error info
 *
 * @example
 * const result = await runMigrations();
 * console.log(`Applied ${result.applied.length} migrations`);
 */
export async function runMigrations(
  migrationsDir?: string
): Promise<MigrationRunResult> {
  const dir = migrationsDir || path.join(process.cwd(), 'migrations');
  const result: MigrationRunResult = {
    applied: [],
    skipped: [],
    errors: [],
  };

  try {
    // Ensure migrations tracking table exists
    await ensureMigrationsTable();

    // Get already applied migrations
    const appliedMigrations = new Set(await getAppliedMigrations());

    // Get all migration files
    const migrationFiles = getMigrationFiles(dir);

    if (migrationFiles.length === 0) {
      console.log('No migration files found');
      return result;
    }

    console.log(`Found ${migrationFiles.length} migration file(s)`);

    // Run each pending migration
    for (const fileInfo of migrationFiles) {
      const migrationName = fileInfo.filename.replace(/\.(ts|js)$/, '');

      if (appliedMigrations.has(migrationName)) {
        result.skipped.push(migrationName);
        continue;
      }

      try {
        console.log(`Running migration: ${migrationName}`);
        
        const migration = await loadMigration(fileInfo.fullPath);

        // Run migration within a transaction
        await withTransaction(async (client) => {
          await migration.up(client);
          await recordMigration(client, migrationName);
        });

        result.applied.push(migrationName);
        console.log(`✓ Applied: ${migrationName}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        result.errors.push({ migration: migrationName, error: errorMessage });
        console.error(`✗ Failed: ${migrationName}`, errorMessage);
        
        // Stop on first error to maintain consistency
        break;
      }
    }

    // Summary
    console.log('\nMigration Summary:');
    console.log(`  Applied: ${result.applied.length}`);
    console.log(`  Skipped: ${result.skipped.length}`);
    console.log(`  Errors:  ${result.errors.length}`);

    return result;
  } catch (error) {
    console.error('Migration runner failed:', error);
    throw error;
  }
}

/**
 * Rolls back the last applied migration.
 *
 * @param migrationsDir - Path to migrations directory (default: ./migrations)
 * @returns Name of the rolled back migration, or null if none
 *
 * @example
 * const rolledBack = await rollbackMigration();
 * if (rolledBack) {
 *   console.log(`Rolled back: ${rolledBack}`);
 * }
 */
export async function rollbackMigration(
  migrationsDir?: string
): Promise<string | null> {
  const dir = migrationsDir || path.join(process.cwd(), 'migrations');

  try {
    // Ensure migrations tracking table exists
    await ensureMigrationsTable();

    // Get the last applied migration
    const result = await query<MigrationRecord>(
      'SELECT name FROM schema_migrations ORDER BY applied_at DESC LIMIT 1'
    );

    if (result.rows.length === 0) {
      console.log('No migrations to rollback');
      return null;
    }

    const lastMigration = result.rows[0];
    if (!lastMigration) {
      console.log('No migrations to rollback');
      return null;
    }
    
    const migrationName = lastMigration.name;
    const filename = `${migrationName}.ts`;
    const fullPath = path.join(dir, filename);

    // Check if migration file exists
    if (!fs.existsSync(fullPath)) {
      // Try .js extension as fallback
      const jsPath = path.join(dir, `${migrationName}.js`);
      if (!fs.existsSync(jsPath)) {
        throw new Error(`Migration file not found: ${filename}`);
      }
    }

    console.log(`Rolling back migration: ${migrationName}`);

    const migration = await loadMigration(fullPath);

    // Run rollback within a transaction
    await withTransaction(async (client) => {
      await migration.down(client);
      await removeMigrationRecord(client, migrationName);
    });

    console.log(`✓ Rolled back: ${migrationName}`);
    return migrationName;
  } catch (error) {
    console.error('Rollback failed:', error);
    throw error;
  }
}

/**
 * Gets the current migration status.
 *
 * @param migrationsDir - Path to migrations directory (default: ./migrations)
 * @returns Object with pending and applied migration names
 */
export async function getMigrationStatus(
  migrationsDir?: string
): Promise<{ pending: string[]; applied: string[] }> {
  const dir = migrationsDir || path.join(process.cwd(), 'migrations');

  try {
    await ensureMigrationsTable();

    const appliedMigrations = new Set(await getAppliedMigrations());
    const migrationFiles = getMigrationFiles(dir);

    const pending: string[] = [];
    const applied: string[] = [];

    for (const fileInfo of migrationFiles) {
      const migrationName = fileInfo.filename.replace(/\.(ts|js)$/, '');
      if (appliedMigrations.has(migrationName)) {
        applied.push(migrationName);
      } else {
        pending.push(migrationName);
      }
    }

    return { pending, applied };
  } catch (error) {
    console.error('Failed to get migration status:', error);
    throw error;
  }
}

/**
 * Generates a timestamp string for migration filenames
 * Format: YYYYMMDDHHmmss
 */
export function generateMigrationTimestamp(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
}

/**
 * Creates a new migration file from template
 *
 * @param description - Migration description (e.g., "create_users_table")
 * @param migrationsDir - Path to migrations directory (default: ./migrations)
 * @returns Path to created migration file
 */
export function createMigrationFile(
  description: string,
  migrationsDir?: string
): string {
  const dir = migrationsDir || path.join(process.cwd(), 'migrations');
  
  // Ensure migrations directory exists
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const timestamp = generateMigrationTimestamp();
  const sanitizedDescription = description.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const filename = `${timestamp}_${sanitizedDescription}.ts`;
  const fullPath = path.join(dir, filename);

  const template = `import { PoolClient } from 'pg';

/**
 * Migration: ${description}
 * Created: ${new Date().toISOString()}
 */
export const name = '${description}';

/**
 * Apply the migration
 */
export async function up(client: PoolClient): Promise<void> {
  // TODO: Implement migration
  // Example:
  // await client.query(\`
  //   CREATE TABLE example (
  //     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  //     name VARCHAR(255) NOT NULL,
  //     created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  //   )
  // \`);
}

/**
 * Rollback the migration
 */
export async function down(client: PoolClient): Promise<void> {
  // TODO: Implement rollback
  // Example:
  // await client.query('DROP TABLE IF EXISTS example');
}
`;

  fs.writeFileSync(fullPath, template, 'utf-8');
  console.log(`Created migration: ${fullPath}`);
  return fullPath;
}
