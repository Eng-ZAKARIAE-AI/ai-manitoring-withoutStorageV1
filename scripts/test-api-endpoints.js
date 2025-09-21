#!/usr/bin/env node

/**
 * Test script to verify API endpoints are working correctly
 * Run with: node scripts/test-api-endpoints.js
 */

const BASE_URL = 'http://localhost:5000';

async function testEndpoint(endpoint, method = 'GET', body = null) {
  const url = `${BASE_URL}${endpoint}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
    console.log(`🌐 Testing ${method} ${endpoint}...`);
    const response = await fetch(url, options);
    
    console.log(`📡 Response: ${response.status} ${response.statusText}`);
    
    const contentType = response.headers.get('content-type');
    console.log(`📋 Content-Type: ${contentType}`);
    
    if (response.ok) {
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        console.log(`✅ Success: ${JSON.stringify(data).substring(0, 100)}...`);
        return data;
      } else {
        const text = await response.text();
        console.log(`⚠️ Non-JSON response: ${text.substring(0, 100)}...`);
        return text;
      }
    } else {
      const errorText = await response.text();
      console.error(`❌ Error: ${errorText.substring(0, 200)}...`);
      return null;
    }
  } catch (error) {
    console.error(`❌ Network error: ${error.message}`);
    return null;
  }
}

async function runTests() {
  console.log('🧪 Starting API endpoint tests...\n');

  // Test basic health endpoint
  console.log('='.repeat(50));
  console.log('1. Testing Health Endpoint');
  console.log('='.repeat(50));
  await testEndpoint('/health');

  // Test API health endpoint
  console.log('\n' + '='.repeat(50));
  console.log('2. Testing API Health Endpoint');
  console.log('='.repeat(50));
  await testEndpoint('/api/health');

  // Test equipment endpoints
  console.log('\n' + '='.repeat(50));
  console.log('3. Testing Equipment Endpoints');
  console.log('='.repeat(50));
  await testEndpoint('/api/equipment');
  await testEndpoint('/api/equipment/CHECK_IN');

  // Test alerts endpoints
  console.log('\n' + '='.repeat(50));
  console.log('4. Testing Alerts Endpoints');
  console.log('='.repeat(50));
  await testEndpoint('/api/alerts');
  await testEndpoint('/api/alerts/recent?limit=5');
  await testEndpoint('/api/alerts/critical');

  // Test stats endpoint
  console.log('\n' + '='.repeat(50));
  console.log('5. Testing Stats Endpoint');
  console.log('='.repeat(50));
  await testEndpoint('/api/stats');

  // Test monitoring endpoints
  console.log('\n' + '='.repeat(50));
  console.log('6. Testing Monitoring Endpoints');
  console.log('='.repeat(50));
  await testEndpoint('/api/monitoring/metrics');
  await testEndpoint('/api/monitoring/alerts');
  await testEndpoint('/api/monitoring/health');

  // Test AI endpoints
  console.log('\n' + '='.repeat(50));
  console.log('7. Testing AI Endpoints');
  console.log('='.repeat(50));
  await testEndpoint('/api/ai/status');
  await testEndpoint('/api/ai/analyze', 'POST', {
    equipmentName: 'TEST-EQ-01',
    status: 'DOWN',
    logs: 'Test log message'
  });

  // Test WhatsApp endpoints
  console.log('\n' + '='.repeat(50));
  console.log('8. Testing WhatsApp Endpoints');
  console.log('='.repeat(50));
  await testEndpoint('/api/whatsapp/status');
  await testEndpoint('/api/whatsapp/test', 'POST');

  // Test equipment status update
  console.log('\n' + '='.repeat(50));
  console.log('9. Testing Equipment Status Update');
  console.log('='.repeat(50));
  await testEndpoint('/api/equipment/1/status', 'PUT', {
    status: 'WARNING'
  });

  console.log('\n' + '='.repeat(50));
  console.log('✅ API endpoint tests completed!');
  console.log('='.repeat(50));
}

// Run tests if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests().catch(console.error);
}

export { testEndpoint, runTests };
