#!/usr/bin/env tsx

import { config } from 'dotenv';
import { checkDatabaseConnection, closeDatabaseConnection } from '../server/database';
import { runMigrations } from './migrate';
import { seedDatabase } from './seed';

// Load environment variables
config();

async function setupDatabase() {
  try {
    console.log('🚀 Setting up AeroGuard database...\n');
    
    // Step 1: Check database connection
    console.log('1️⃣ Checking database connection...');
    const connected = await checkDatabaseConnection();
    if (!connected) {
      console.error('❌ Cannot connect to database. Please check your DATABASE_URL and ensure PostgreSQL is running.');
      process.exit(1);
    }
    console.log('✅ Database connection successful\n');
    
    // Step 2: Run migrations
    console.log('2️⃣ Running database migrations...');
    await runMigrations();
    console.log('✅ Migrations completed\n');
    
    // Step 3: Seed database
    console.log('3️⃣ Seeding database with initial data...');
    await seedDatabase();
    console.log('✅ Database seeding completed\n');
    
    console.log('🎉 Database setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('   1. Start the development server: npm run dev');
    console.log('   2. Open the application: http://localhost:5000');
    console.log('   3. View database: npm run db:studio');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  } finally {
    await closeDatabaseConnection();
  }
}

// Run setup if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupDatabase();
}

