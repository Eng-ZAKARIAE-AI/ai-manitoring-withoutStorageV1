#!/usr/bin/env tsx

import { db } from '../server/database';
import { equipment, alerts, systemStats, users } from '@shared/schema';
import { config } from 'dotenv';

// Load environment variables
config();

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Clear existing data (in development only)
    if (process.env.NODE_ENV === 'development') {
      console.log('🧹 Clearing existing data...');
      await db.delete(alerts);
      await db.delete(equipment);
      await db.delete(systemStats);
      await db.delete(users);
    }
    
    // Seed equipment data
    console.log('📦 Seeding equipment data...');
    const equipmentData = [
      {
        id: '1',
        name: 'ATB-C01',
        type: 'ATB',
        area: 'CHECK_IN',
        location: 'Comptoir 1',
        status: 'UP',
        uptime: '99.2%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '2',
        name: 'BTB-C05',
        type: 'BTB',
        area: 'CHECK_IN',
        location: 'Comptoir 5',
        status: 'DOWN',
        uptime: '87.3%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '3',
        name: 'MSR-C03',
        type: 'MSR',
        area: 'CHECK_IN',
        location: 'Comptoir 3',
        status: 'UP',
        uptime: '98.7%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '4',
        name: 'BGR-G12',
        type: 'BGR',
        area: 'BOARDING',
        location: 'Porte 12',
        status: 'UP',
        uptime: '99.8%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '5',
        name: 'DCP-G08',
        type: 'DCP',
        area: 'BOARDING',
        location: 'Porte 8',
        status: 'WARNING',
        uptime: '96.1%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '6',
        name: 'PC-G15',
        type: 'PC',
        area: 'BOARDING',
        location: 'Porte 15',
        status: 'UP',
        uptime: '97.3%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '7',
        name: 'PC-BO01',
        type: 'PC',
        area: 'BACKOFFICE',
        location: 'Bureau principal',
        status: 'UP',
        uptime: '99.9%',
        lastUpdate: new Date(),
        metadata: {}
      },
      {
        id: '8',
        name: 'DCP-BO03',
        type: 'DCP',
        area: 'BACKOFFICE',
        location: 'Imprimante centrale',
        status: 'UP',
        uptime: '98.1%',
        lastUpdate: new Date(),
        metadata: {}
      }
    ];
    
    await db.insert(equipment).values(equipmentData);
    console.log(`✅ Inserted ${equipmentData.length} equipment records`);
    
    // Seed alerts data
    console.log('🚨 Seeding alerts data...');
    const alertsData = [
      {
        id: '1',
        equipmentId: '2',
        equipmentName: 'BTB-C05',
        level: 'CRITICAL',
        message: 'Équipement BTB-C05 en panne - Écran noir détecté',
        timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
        resolved: 0,
        whatsappSent: 1,
        aiAnalysis: 'Analyse IA: Problème probable de carte graphique ou d\'alimentation. Recommandation: Vérifier les connexions et redémarrer l\'équipement.'
      },
      {
        id: '2',
        equipmentId: '5',
        equipmentName: 'DCP-G08',
        level: 'MAJOR',
        message: 'Équipement DCP-G08 - Imprimante en erreur',
        timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
        resolved: 0,
        whatsappSent: 0,
        aiAnalysis: 'Analyse IA: Erreur d\'impression probablement due à un bourrage papier. Recommandation: Vérifier le bac d\'impression et nettoyer les rouleaux.'
      },
      {
        id: '3',
        equipmentId: '1',
        equipmentName: 'ATB-C01',
        level: 'MINOR',
        message: 'Équipement ATB-C01 - Performance dégradée',
        timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
        resolved: 0,
        whatsappSent: 0,
        aiAnalysis: 'Analyse IA: Utilisation CPU élevée détectée. Recommandation: Redémarrer l\'application ou l\'équipement si nécessaire.'
      },
      {
        id: '4',
        equipmentId: '3',
        equipmentName: 'MSR-C03',
        level: 'RESOLVED',
        message: 'Équipement MSR-C03 - Problème résolu',
        timestamp: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
        resolved: 1,
        whatsappSent: 1,
        aiAnalysis: 'Analyse IA: Problème de connexion réseau résolu automatiquement.'
      }
    ];
    
    await db.insert(alerts).values(alertsData);
    console.log(`✅ Inserted ${alertsData.length} alert records`);
    
    // Seed system stats
    console.log('📊 Seeding system stats...');
    const statsData = {
      id: '1',
      globalAvailability: '94.7%',
      resolvedIncidents: 23,
      avgResolutionTime: '12m',
      whatsappAlerts: 8,
      lastUpdate: new Date()
    };
    
    await db.insert(systemStats).values(statsData);
    console.log('✅ Inserted system stats record');
    
    // Seed users data
    console.log('👥 Seeding users data...');
    const usersData = [
      {
        id: '1',
        username: 'admin',
        email: 'admin@aeroguard.com',
        role: 'admin',
        createdAt: new Date()
      },
      {
        id: '2',
        username: 'technician1',
        email: 'tech1@aeroguard.com',
        role: 'technician',
        createdAt: new Date()
      },
      {
        id: '3',
        username: 'technician2',
        email: 'tech2@aeroguard.com',
        role: 'technician',
        createdAt: new Date()
      }
    ];
    
    await db.insert(users).values(usersData);
    console.log(`✅ Inserted ${usersData.length} user records`);
    
    console.log('🎉 Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeding if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase();
}

