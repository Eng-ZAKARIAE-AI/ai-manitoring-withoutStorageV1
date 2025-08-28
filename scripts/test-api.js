#!/usr/bin/env node

/**
 * Script de test des API AeroGuard
 * Vérifie que tous les endpoints fonctionnent correctement
 */

const https = require('https');
const http = require('http');

// Configuration
const BASE_URL = process.env.TEST_URL || 'http://localhost:5000';
const TIMEOUT = 10000; // 10 secondes

// Couleurs pour la console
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

function logHeader(message) {
  console.log('\n' + '='.repeat(60));
  log(message, 'bright');
  console.log('='.repeat(60));
}

function logTest(name, status, details = '') {
  const statusIcon = status === 'PASS' ? '✅' : '❌';
  const statusColor = status === 'PASS' ? 'green' : 'red';
  log(`${statusIcon} ${name}`, statusColor);
  if (details) {
    log(`   ${details}`, 'cyan');
  }
}

// Fonction utilitaire pour faire des requêtes HTTP
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https://');
    const client = isHttps ? https : http;
    
    const requestOptions = {
      timeout: TIMEOUT,
      ...options
    };

    const req = client.request(url, requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (error) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

// Tests des endpoints
async function testHealthEndpoint() {
  try {
    const response = await makeRequest(`${BASE_URL}/health`);
    if (response.status === 200) {
      logTest('Health Check', 'PASS', `Status: ${response.status}`);
      return true;
    } else {
      logTest('Health Check', 'FAIL', `Status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logTest('Health Check', 'FAIL', error.message);
    return false;
  }
}

async function testAIStatus() {
  try {
    const response = await makeRequest(`${BASE_URL}/api/ai/status`);
    if (response.status === 200) {
      logTest('AI Service Status', 'PASS', `Status: ${response.status}, AI: ${response.data.status}`);
      return true;
    } else {
      logTest('AI Service Status', 'FAIL', `Status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logTest('AI Service Status', 'FAIL', error.message);
    return false;
  }
}

async function testWhatsAppStatus() {
  try {
    const response = await makeRequest(`${BASE_URL}/api/whatsapp/status`);
    if (response.status === 200) {
      logTest('WhatsApp Service Status', 'PASS', `Status: ${response.status}, Configured: ${response.data.configured}`);
      return true;
    } else {
      logTest('WhatsApp Service Status', 'FAIL', `Status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logTest('WhatsApp Service Status', 'FAIL', error.message);
    return false;
  }
}

async function testEquipmentEndpoints() {
  try {
    // Test GET /api/equipment
    const equipmentResponse = await makeRequest(`${BASE_URL}/api/equipment`);
    if (equipmentResponse.status === 200) {
      logTest('Equipment List', 'PASS', `Status: ${equipmentResponse.status}, Count: ${equipmentResponse.data.length}`);
    } else {
      logTest('Equipment List', 'FAIL', `Status: ${equipmentResponse.status}`);
      return false;
    }

    // Test GET /api/stats
    const statsResponse = await makeRequest(`${BASE_URL}/api/stats`);
    if (statsResponse.status === 200) {
      logTest('System Stats', 'PASS', `Status: ${statsResponse.status}`);
    } else {
      logTest('System Stats', 'FAIL', `Status: ${statsResponse.status}`);
      return false;
    }

    return true;
  } catch (error) {
    logTest('Equipment Endpoints', 'FAIL', error.message);
    return false;
  }
}

async function testAIAnalysis() {
  try {
    const testData = {
      equipmentName: 'ATB-C03',
      status: 'WARNING',
      logs: 'Test de l\'API IA - AeroGuard'
    };

    const response = await makeRequest(`${BASE_URL}/api/ai/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });

    if (response.status === 200) {
      logTest('AI Analysis', 'PASS', `Status: ${response.status}, Model: ${response.data.modelUsed}`);
      return true;
    } else {
      logTest('AI Analysis', 'FAIL', `Status: ${response.status}, Error: ${response.data?.message || 'Unknown'}`);
      return false;
    }
  } catch (error) {
    logTest('AI Analysis', 'FAIL', error.message);
    return false;
  }
}

async function testWhatsAppAlert() {
  try {
    const testData = {
      equipmentName: 'BGR-G12',
      message: 'Test de l\'API WhatsApp - AeroGuard',
      alertLevel: 'MINOR'
    };

    const response = await makeRequest(`${BASE_URL}/api/whatsapp/alert`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testData)
    });

    if (response.status === 200) {
      logTest('WhatsApp Alert', 'PASS', `Status: ${response.status}, Success: ${response.data.success}`);
      return true;
    } else {
      logTest('WhatsApp Alert', 'FAIL', `Status: ${response.status}, Error: ${response.data?.message || 'Unknown'}`);
      return false;
    }
  } catch (error) {
    logTest('WhatsApp Alert', 'FAIL', error.message);
    return false;
  }
}

async function testGlobalHealth() {
  try {
    const response = await makeRequest(`${BASE_URL}/api/health`);
    if (response.status === 200) {
      logTest('Global Health Check', 'PASS', `Status: ${response.status}, Overall: ${response.data.status}`);
      
      // Afficher le détail des services
      if (response.data.services) {
        Object.entries(response.data.services).forEach(([service, info]) => {
          const serviceStatus = info.status === 'operational' ? '✅' : '❌';
          log(`   ${serviceStatus} ${service}: ${info.status}`, info.status === 'operational' ? 'green' : 'red');
        });
      }
      
      return true;
    } else {
      logTest('Global Health Check', 'FAIL', `Status: ${response.status}`);
      return false;
    }
  } catch (error) {
    logTest('Global Health Check', 'FAIL', error.message);
    return false;
  }
}

// Fonction principale de test
async function runAllTests() {
  logHeader('🧪 TESTS DES API AEROGUARD');
  log(`URL de base: ${BASE_URL}`, 'blue');
  log(`Timeout: ${TIMEOUT}ms`, 'blue');
  
  const startTime = Date.now();
  const results = [];
  
  // Tests de base
  results.push(await testHealthEndpoint());
  results.push(await testGlobalHealth());
  
  // Tests des services
  results.push(await testAIStatus());
  results.push(await testWhatsAppStatus());
  
  // Tests des endpoints métier
  results.push(await testEquipmentEndpoints());
  results.push(await testAIAnalysis());
  results.push(await testWhatsAppAlert());
  
  // Résumé
  const endTime = Date.now();
  const duration = endTime - startTime;
  const passedTests = results.filter(Boolean).length;
  const totalTests = results.length;
  
  logHeader('📊 RÉSUMÉ DES TESTS');
  log(`Tests réussis: ${passedTests}/${totalTests}`, passedTests === totalTests ? 'green' : 'yellow');
  log(`Durée totale: ${duration}ms`, 'blue');
  
  if (passedTests === totalTests) {
    log('🎉 Tous les tests sont passés avec succès!', 'green');
    log('✅ AeroGuard est prêt pour la production!', 'green');
  } else {
    log('⚠️  Certains tests ont échoué. Vérifiez la configuration.', 'yellow');
    log('🔧 Consultez les logs ci-dessus pour plus de détails.', 'yellow');
  }
  
  return passedTests === totalTests;
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  log('❌ Erreur non gérée:', 'red');
  console.error(reason);
  process.exit(1);
});

// Exécuter les tests si le script est appelé directement
if (require.main === module) {
  runAllTests()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      log(`❌ Erreur fatale: ${error.message}`, 'red');
      process.exit(1);
    });
}

module.exports = {
  runAllTests,
  testHealthEndpoint,
  testAIStatus,
  testWhatsAppStatus,
  testEquipmentEndpoints,
  testAIAnalysis,
  testWhatsAppAlert,
  testGlobalHealth
};
