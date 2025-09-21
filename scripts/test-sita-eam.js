#!/usr/bin/env node

/**
 * Test script for SITA EAM integration
 * Run with: node scripts/test-sita-eam.js
 */

const BASE_URL = 'http://localhost:3000'; // Adjust if your server runs on different port

async function testSitaEamEndpoints() {
  console.log('🧪 Testing SITA EAM Integration...\n');

  try {
    // Test 1: Connection test
    console.log('1️⃣ Testing SITA EAM connection...');
    const connectionResponse = await fetch(`${BASE_URL}/api/sita-eam/test-connection`);
    const connectionData = await connectionResponse.json();
    
    if (connectionResponse.ok) {
      console.log('✅ Connection test successful:', connectionData.message);
    } else {
      console.log('❌ Connection test failed:', connectionData.message);
    }

    // Test 2: Get SITA EAM status
    console.log('\n2️⃣ Testing SITA EAM status endpoint...');
    const statusResponse = await fetch(`${BASE_URL}/api/sita-eam/status?area=CHECK_IN`);
    const statusData = await statusResponse.json();
    
    if (statusResponse.ok) {
      console.log('✅ Status endpoint successful');
      console.log(`   Source: ${statusData.source}`);
      console.log(`   Dashboard URL: ${statusData.dashboardUrl}`);
      console.log(`   Equipment count: ${statusData.equipment?.length || 0}`);
      console.log(`   Alerts count: ${statusData.alerts?.length || 0}`);
    } else {
      console.log('❌ Status endpoint failed:', statusData.message);
    }

    // Test 3: Test sync endpoint
    console.log('\n3️⃣ Testing SITA EAM sync endpoint...');
    const syncResponse = await fetch(`${BASE_URL}/api/sita-eam/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        area: 'CHECK_IN',
        type: 'ATB'
      })
    });
    const syncData = await syncResponse.json();
    
    if (syncResponse.ok) {
      console.log('✅ Sync endpoint successful');
      console.log(`   Equipment synced: ${syncData.equipmentSynced}`);
      console.log(`   Alerts synced: ${syncData.alertsSynced}`);
    } else {
      console.log('❌ Sync endpoint failed:', statusData.message);
    }

    // Test 4: Test general EAM webhook
    console.log('\n4️⃣ Testing general EAM webhook...');
    const webhookResponse = await fetch(`${BASE_URL}/api/eam/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        equipmentId: 'TEST-EQUIPMENT-001',
        status: 'DOWN',
        message: 'Test equipment malfunction',
        level: 'CRITICAL',
        metadata: {
          test: true,
          timestamp: new Date().toISOString()
        }
      })
    });
    const webhookData = await webhookResponse.json();
    
    if (webhookResponse.ok) {
      console.log('✅ Webhook endpoint successful');
      console.log(`   Equipment updated: ${webhookData.equipment?.name}`);
    } else {
      console.log('❌ Webhook endpoint failed:', webhookData.message);
    }

    // Test 5: Test general EAM status
    console.log('\n5️⃣ Testing general EAM status endpoint...');
    const generalStatusResponse = await fetch(`${BASE_URL}/api/eam/status?area=CHECK_IN`);
    const generalStatusData = await generalStatusResponse.json();
    
    if (generalStatusResponse.ok) {
      console.log('✅ General EAM status endpoint successful');
      console.log(`   Equipment count: ${generalStatusData.equipment?.length || 0}`);
      console.log(`   Summary: ${JSON.stringify(generalStatusData.summary)}`);
    } else {
      console.log('❌ General EAM status endpoint failed:', generalStatusData.message);
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }

  console.log('\n🏁 SITA EAM integration tests completed!');
}

// Run tests if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testSitaEamEndpoints();
}

export { testSitaEamEndpoints };
