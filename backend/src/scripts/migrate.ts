#!/usr/bin/env ts-node
/**
 * Migration CLI Script
 * 
 * Usage:
 *   npm run migrate           - Run all pending migrations
 *   npm run migrate:rollback  - Rollback the last migration
 *   npm run migrate:status    - Show migration status
 *   npm run migrate:create    - Create a new migration file
 */

import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables first
dotenv.config();

import {
  runMigrations,
  rollbackMigration,
  getMigrationStatus,
  createMigrationFile,
} from '../config/migrations';
import { end } from '../config/database';

const MIGRATIONS_DIR = path.join(__dirname, '../../migrations');

async function main(): Promise<void> {
  const command = process.argv[2] || 'up';
  const arg = process.argv[3];

  try {
    switch (command) {
      case 'up':
      case 'run':
        console.log('Running migrations...\n');
        const runResult = await runMigrations(MIGRATIONS_DIR);
        
        if (runResult.errors.length > 0) {
          process.exit(1);
        }
        break;

      case 'down':
      case 'rollback':
        console.log('Rolling back last migration...\n');
        const rolledBack = await rollbackMigration(MIGRATIONS_DIR);
        
        if (!rolledBack) {
          console.log('Nothing to rollback');
        }
        break;

      case 'status':
        console.log('Checking migration status...\n');
        const status = await getMigrationStatus(MIGRATIONS_DIR);
        
        console.log('Applied migrations:');
        if (status.applied.length === 0) {
          console.log('  (none)');
        } else {
          status.applied.forEach((m) => console.log(`  ✓ ${m}`));
        }
        
        console.log('\nPending migrations:');
        if (status.pending.length === 0) {
          console.log('  (none)');
        } else {
          status.pending.forEach((m) => console.log(`  ○ ${m}`));
        }
        break;

      case 'create':
        if (!arg) {
          console.error('Usage: npm run migrate:create <description>');
          console.error('Example: npm run migrate:create create_users_table');
          process.exit(1);
        }
        
        console.log(`Creating new migration: ${arg}\n`);
        createMigrationFile(arg, MIGRATIONS_DIR);
        console.log(`\nEdit the migration file to add your schema changes.`);
        break;

      case 'help':
      default:
        console.log('Migration CLI');
        console.log('\nUsage:');
        console.log('  npm run migrate           - Run all pending migrations');
        console.log('  npm run migrate:rollback  - Rollback the last migration');
        console.log('  npm run migrate:status    - Show migration status');
        console.log('  npm run migrate:create <name> - Create a new migration');
        console.log('\nExamples:');
        console.log('  npm run migrate:create create_users_table');
        console.log('  npm run migrate:create add_index_to_events');
        break;
    }
  } catch (error) {
    console.error('\nMigration error:', error);
    process.exit(1);
  } finally {
    // Always close the database connection
    await end();
  }
}

// Run the script
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
