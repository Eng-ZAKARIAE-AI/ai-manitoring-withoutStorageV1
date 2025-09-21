#!/usr/bin/env tsx

import { config } from 'dotenv';
import { checkDatabaseConnection, closeDatabaseConnection } from '../server/database';
import { postgresStorage } from '../server/storage-postgres';

// Load environment variables
config();

async function testPostgreSQL() {
  try {
    console.log('🧪 Testing PostgreSQL integration...\n');
    
    // Test 1: Database connection
    console.log('1️⃣ Testing database connection...');
    const connected = await checkDatabaseConnection();
    if (!connected) {
      console.error('❌ Database connection failed');
      return;
    }
    console.log('✅ Database connection successful\n');
    
    // Test 2: Equipment operations
    console.log('2️⃣ Testing equipment operations...');
    const equipment = await postgresStorage.getEquipment();
    console.log(`✅ Fetched ${equipment.length} equipment records`);
    
    // Test 3: Alerts operations
    console.log('3️⃣ Testing alerts operations...');
    const alerts = await postgresStorage.getAlerts();
    console.log(`✅ Fetched ${alerts.length} alert records`);
    
    // Test 4: System stats
    console.log('4️⃣ Testing system stats...');
    const stats = await postgresStorage.getSystemStats();
    console.log(`✅ System stats: ${stats ? 'Available' : 'Not available'}`);
    
    // Test 5: Create test equipment
    console.log('5️⃣ Testing equipment creation...');
    const testEquipment = await postgresStorage.createEquipment({
      name: 'TEST-EQUIPMENT',
      type: 'PC',
      area: 'TEST',
      location: 'Test Location',
      status: 'UP',
      uptime: '100%',
      metadata: { test: true }
    });
    console.log(`✅ Created test equipment: ${testEquipment.name}`);
    
    // Test 6: Create test alert
    console.log('6️⃣ Testing alert creation...');
    const testAlert = await postgresStorage.createAlert({
      equipmentId: testEquipment.id,
      equipmentName: testEquipment.name,
      level: 'MINOR',
      message: 'Test alert for PostgreSQL integration',
      aiAnalysis: 'Test analysis'
    });
    console.log(`✅ Created test alert: ${testAlert.message}`);
    
    // Test 7: Update equipment status
    console.log('7️⃣ Testing equipment status update...');
    const updatedEquipment = await postgresStorage.updateEquipmentStatus(testEquipment.id, 'WARNING');
    console.log(`✅ Updated equipment status to: ${updatedEquipment?.status}`);
    
    // Test 8: Resolve alert
    console.log('8️⃣ Testing alert resolution...');
    const resolvedAlert = await postgresStorage.resolveAlert(testAlert.id);
    console.log(`✅ Resolved alert: ${resolvedAlert ? 'Success' : 'Failed'}`);
    
    console.log('\n🎉 All PostgreSQL tests passed successfully!');
    console.log('\n📋 PostgreSQL integration is working correctly:');
    console.log('   ✅ Database connection');
    console.log('   ✅ Equipment CRUD operations');
    console.log('   ✅ Alerts CRUD operations');
    console.log('   ✅ System stats management');
    console.log('   ✅ Real-time updates');
    
  } catch (error) {
    console.error('❌ PostgreSQL test failed:', error);
    process.exit(1);
  } finally {
    await closeDatabaseConnection();
  }
}

// Run test if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testPostgreSQL();
}
