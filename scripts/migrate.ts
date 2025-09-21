#!/usr/bin/env tsx

import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { db, client } from '../server/database';
import { config } from 'dotenv';

// Load environment variables
config();

async function runMigrations() {
  try {
    console.log('🔄 Starting database migrations...');
    
    // Check database connection
    await client`SELECT 1`;
    console.log('✅ Database connection verified');
    
    // Run migrations
    await migrate(db, { migrationsFolder: './drizzle' });
    console.log('✅ Database migrations completed successfully');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run migrations if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations();
}

