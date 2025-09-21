import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { config } from 'dotenv';
import * as schema from '@shared/schema';

// Load environment variables
config();

// Database configuration
const DATABASE_URL = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`;

if (!DATABASE_URL) {
  throw new Error('Database URL is required. Please set DATABASE_URL or individual DB_* variables in your .env file');
}

// Create postgres client with connection pooling
const client = postgres(DATABASE_URL, {
  max: parseInt(process.env.DB_POOL_MAX || '10'),
  idle_timeout: parseInt(process.env.DB_POOL_IDLE_TIMEOUT_MS || '30000'),
  connect_timeout: 60,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Create drizzle instance
export const db = drizzle(client, { schema });

// Export the postgres client for direct queries if needed
export { client };

// Database health check
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await client`SELECT 1`;
    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

// Graceful shutdown
export async function closeDatabaseConnection(): Promise<void> {
  try {
    await client.end();
    console.log('✅ Database connection closed');
  } catch (error) {
    console.error('❌ Error closing database connection:', error);
  }
}

