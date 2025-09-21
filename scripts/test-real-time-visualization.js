#!/usr/bin/env node

/**
 * Test script for real-time equipment visualization
 * Simulates equipment status changes to demonstrate live updates
 */

import http from 'http';

const BASE_URL = 'http://localhost:5000';

// Equipment IDs from the default data
const EQUIPMENT_IDS = [
  '1', // ATB-C01
  '2', // BTB-C05
  '3', // MSR-C03
  '4', // BGR-G12
  '5', // DCP-G08
  '6', // PC-G15
  '7', // PC-BO01
  '8'  // DCP-BO03
];

const STATUSES = ['UP', 'DOWN', 'WARNING', 'OFFLINE'];

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          resolve(response);
        } catch (error) {
          resolve(body);
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function updateEquipmentStatus(equipmentId, status) {
  try {
    console.log(`🔄 Updating equipment ${equipmentId} to status: ${status}`);
    const response = await makeRequest('PUT', `/api/equipment/${equipmentId}/status`, { status });
    console.log(`✅ Equipment ${equipmentId} updated successfully`);
    return response;
  } catch (error) {
    console.error(`❌ Failed to update equipment ${equipmentId}:`, error.message);
  }
}

async function getEquipmentStatus() {
  try {
    const response = await makeRequest('GET', '/api/equipment');
    console.log('📊 Current equipment status:');
    response.forEach(eq => {
      const statusIcon = eq.status === 'UP' ? '🟢' : 
                        eq.status === 'DOWN' ? '🔴' : 
                        eq.status === 'WARNING' ? '🟡' : '⚫';
      console.log(`  ${statusIcon} ${eq.name}: ${eq.status} (${eq.uptime})`);
    });
    return response;
  } catch (error) {
    console.error('❌ Failed to get equipment status:', error.message);
  }
}

async function simulateRealTimeUpdates() {
  console.log('🚀 Starting real-time equipment status simulation...\n');
  
  // Initial status check
  await getEquipmentStatus();
  console.log('\n' + '='.repeat(60) + '\n');

  let cycle = 1;
  
  // Simulate status changes every 5 seconds
  const interval = setInterval(async () => {
    console.log(`\n🔄 Cycle ${cycle} - Simulating status changes...\n`);
    
    // Randomly select 2-3 equipment to change status
    const numChanges = Math.floor(Math.random() * 2) + 2;
    const selectedEquipment = [];
    
    for (let i = 0; i < numChanges; i++) {
      const randomId = EQUIPMENT_IDS[Math.floor(Math.random() * EQUIPMENT_IDS.length)];
      if (!selectedEquipment.includes(randomId)) {
        selectedEquipment.push(randomId);
      }
    }
    
    // Update selected equipment with random status
    for (const equipmentId of selectedEquipment) {
      const randomStatus = STATUSES[Math.floor(Math.random() * STATUSES.length)];
      await updateEquipmentStatus(equipmentId, randomStatus);
      
      // Small delay between updates
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('\n' + '-'.repeat(40));
    await getEquipmentStatus();
    console.log('\n' + '='.repeat(60));
    
    cycle++;
    
    // Stop after 10 cycles (50 seconds)
    if (cycle > 10) {
      clearInterval(interval);
      console.log('\n✅ Real-time simulation completed!');
      console.log('🎯 The visualization should have shown live updates in the dashboard.');
      process.exit(0);
    }
  }, 5000);
}

async function testSpecificScenarios() {
  console.log('🎭 Testing specific scenarios...\n');
  
  // Scenario 1: Critical failure simulation
  console.log('🔥 Scenario 1: Critical failure simulation');
  await updateEquipmentStatus('2', 'DOWN'); // BTB-C05
  await updateEquipmentStatus('5', 'DOWN'); // DCP-G08
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Scenario 2: Warning conditions
  console.log('\n⚠️ Scenario 2: Warning conditions');
  await updateEquipmentStatus('3', 'WARNING'); // MSR-C03
  await updateEquipmentStatus('6', 'WARNING'); // PC-G15
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Scenario 3: Recovery
  console.log('\n🔄 Scenario 3: Equipment recovery');
  await updateEquipmentStatus('2', 'UP'); // BTB-C05
  await updateEquipmentStatus('3', 'UP'); // MSR-C03
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Scenario 4: Offline equipment
  console.log('\n⚫ Scenario 4: Equipment going offline');
  await updateEquipmentStatus('7', 'OFFLINE'); // PC-BO01
  await updateEquipmentStatus('8', 'OFFLINE'); // DCP-BO03
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Scenario 5: Full recovery
  console.log('\n✅ Scenario 5: Full system recovery');
  await updateEquipmentStatus('5', 'UP'); // DCP-G08
  await updateEquipmentStatus('6', 'UP'); // PC-G15
  await updateEquipmentStatus('7', 'UP'); // PC-BO01
  await updateEquipmentStatus('8', 'UP'); // DCP-BO03
  
  console.log('\n🎉 All scenarios completed!');
  await getEquipmentStatus();
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] || 'random';
  
  try {
    // Check if server is running
    console.log('🔍 Checking server status...');
    await makeRequest('GET', '/health');
    console.log('✅ Server is running\n');
    
    if (mode === 'scenarios') {
      await testSpecificScenarios();
    } else {
      await simulateRealTimeUpdates();
    }
    
  } catch (error) {
    console.error('❌ Server is not running. Please start the server first:');
    console.error('   npm run dev');
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Simulation stopped by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n🛑 Simulation stopped');
  process.exit(0);
});

// Run the main function
main();
