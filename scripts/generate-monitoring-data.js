#!/usr/bin/env node

/**
 * Script pour générer des données de monitoring en temps réel
 * Simule des changements de métriques système pour tester le monitoring
 */

const BASE_URL = 'http://localhost:5000';

// Couleurs pour les logs
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function makeRequest(method, path, data = null) {
  try {
    const url = `${BASE_URL}${path}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    const responseData = await response.json();
    
    return { status: response.status, data: responseData };
  } catch (error) {
    throw error;
  }
}

async function createTestAlert(type, severity, message) {
  try {
    const response = await makeRequest('POST', '/api/monitoring/test-alert', {
      type,
      severity,
      message
    });
    
    if (response.status === 200) {
      log(`✅ Created ${severity} alert: ${message}`, 'green');
    } else {
      log(`❌ Failed to create alert: ${message}`, 'red');
    }
  } catch (error) {
    log(`❌ Error creating alert: ${error.message}`, 'red');
  }
}

async function simulateSystemLoad() {
  log('\n🔄 Simulating system load changes...', 'cyan');
  
  // Simuler des pics de CPU
  await createTestAlert('performance', 'medium', 'High CPU usage detected (85%)');
  
  // Attendre 3 secondes
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Simuler des problèmes de mémoire
  await createTestAlert('performance', 'high', 'Memory usage critical (92%)');
  
  // Attendre 2 secondes
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Simuler des problèmes de réseau
  await createTestAlert('availability', 'medium', 'Network latency increased');
  
  // Attendre 2 secondes
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Simuler une récupération
  await createTestAlert('performance', 'low', 'System performance improving');
}

async function simulateEquipmentIssues() {
  log('\n🛩️ Simulating equipment issues...', 'cyan');
  
  // Simuler des problèmes d'équipements
  await createTestAlert('error', 'critical', 'Check-in terminal #3 offline');
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await createTestAlert('error', 'high', 'Boarding gate system slow response');
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await createTestAlert('error', 'medium', 'Back office printer malfunction');
}

async function simulateSITAIntegrationIssues() {
  log('\n🌐 Simulating SITA integration issues...', 'cyan');
  
  // Simuler des problèmes d'intégration SITA
  await createTestAlert('availability', 'high', 'SITA API connection timeout');
  
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  await createTestAlert('availability', 'medium', 'SITA data sync delayed');
  
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await createTestAlert('availability', 'low', 'SITA connection restored');
}

async function runMonitoringSimulation() {
  log('\n🚀 Starting AeroGuard Monitoring Simulation', 'bright');
  log('=' .repeat(60), 'cyan');
  
  try {
    // Vérifier que le serveur fonctionne
    const healthCheck = await makeRequest('GET', '/health');
    if (healthCheck.status === 200) {
      log('✅ Server is running', 'green');
    } else {
      log('❌ Server is not responding', 'red');
      return;
    }
    
    // Simulation en boucle
    let cycle = 1;
    const maxCycles = 5;
    
    while (cycle <= maxCycles) {
      log(`\n📊 Cycle ${cycle}/${maxCycles}`, 'magenta');
      
      await simulateSystemLoad();
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      await simulateEquipmentIssues();
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      await simulateSITAIntegrationIssues();
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      cycle++;
    }
    
    log('\n✅ Monitoring simulation completed!', 'green');
    log('Check the dashboard at http://localhost:5174 to see real-time updates', 'cyan');
    
  } catch (error) {
    log(`❌ Simulation failed: ${error.message}`, 'red');
  }
}

// Exécuter la simulation
runMonitoringSimulation().catch(console.error);
