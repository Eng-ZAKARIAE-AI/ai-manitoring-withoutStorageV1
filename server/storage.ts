import { type Equipment, type InsertEquipment, type Alert, type InsertAlert, type SystemStats, type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Equipment operations
  getEquipment(): Promise<Equipment[]>;
  getEquipmentById(id: string): Promise<Equipment | undefined>;
  getEquipmentByArea(area: string): Promise<Equipment[]>;
  createEquipment(equipment: InsertEquipment): Promise<Equipment>;
  updateEquipmentStatus(id: string, status: string): Promise<Equipment | undefined>;
  
  // Alert operations
  getAlerts(): Promise<Alert[]>;
  getRecentAlerts(limit?: number): Promise<Alert[]>;
  getCriticalAlerts(): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  resolveAlert(id: string): Promise<Alert | undefined>;
  
  // System stats
  getSystemStats(): Promise<SystemStats | undefined>;
  updateSystemStats(stats: Partial<SystemStats>): Promise<SystemStats>;
  
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class MemStorage implements IStorage {
  private equipment: Map<string, Equipment> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private stats: SystemStats | undefined;
  private users: Map<string, User> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Initialize default equipment
    const defaultEquipment: Equipment[] = [
      { id: '1', name: 'ATB-C01', type: 'ATB', area: 'CHECK_IN', location: 'Comptoir 1', status: 'UP', uptime: '99.2%', lastUpdate: new Date(), metadata: {} },
      { id: '2', name: 'BTB-C05', type: 'BTB', area: 'CHECK_IN', location: 'Comptoir 5', status: 'DOWN', uptime: '87.3%', lastUpdate: new Date(), metadata: {} },
      { id: '3', name: 'MSR-C03', type: 'MSR', area: 'CHECK_IN', location: 'Comptoir 3', status: 'UP', uptime: '98.7%', lastUpdate: new Date(), metadata: {} },
      { id: '4', name: 'BGR-G12', type: 'BGR', area: 'BOARDING', location: 'Porte 12', status: 'UP', uptime: '99.8%', lastUpdate: new Date(), metadata: {} },
      { id: '5', name: 'DCP-G08', type: 'DCP', area: 'BOARDING', location: 'Porte 8', status: 'WARNING', uptime: '96.1%', lastUpdate: new Date(), metadata: {} },
      { id: '6', name: 'PC-G15', type: 'PC', area: 'BOARDING', location: 'Porte 15', status: 'UP', uptime: '97.3%', lastUpdate: new Date(), metadata: {} },
      { id: '7', name: 'PC-BO01', type: 'PC', area: 'BACKOFFICE', location: 'Bureau principal', status: 'UP', uptime: '99.9%', lastUpdate: new Date(), metadata: {} },
      { id: '8', name: 'DCP-BO03', type: 'DCP', area: 'BACKOFFICE', location: 'Imprimante centrale', status: 'UP', uptime: '98.1%', lastUpdate: new Date(), metadata: {} },
    ];

    defaultEquipment.forEach(eq => this.equipment.set(eq.id, eq));

    // Initialize default alerts
    const defaultAlerts: Alert[] = [
      {
        id: '1',
        equipmentId: '2',
        equipmentName: 'BTB-C05',
        level: 'CRITICAL',
        message: 'Équipement BTB-C05 en panne - Écran noir détecté',
        timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
        resolved: 0,
        whatsappSent: 1,
        aiAnalysis: 'Analyse IA: Problème probable de carte graphique ou d\'alimentation. Recommandation: Vérifier les connexions et redémarrer l\'équipement.',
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
        aiAnalysis: 'Analyse IA: Erreur d\'impression probablement due à un bourrage papier. Recommandation: Vérifier le bac d\'impression et nettoyer les rouleaux.',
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
        aiAnalysis: 'Analyse IA: Utilisation CPU élevée détectée. Recommandation: Redémarrer l\'application ou l\'équipement si nécessaire.',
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
        aiAnalysis: 'Analyse IA: Problème de connexion réseau résolu automatiquement.',
      },
    ];

    defaultAlerts.forEach(alert => this.alerts.set(alert.id, alert));

    // Initialize system stats
    this.stats = {
      id: '1',
      globalAvailability: '94.7%',
      resolvedIncidents: 23,
      avgResolutionTime: '12m',
      whatsappAlerts: 8,
      lastUpdate: new Date(),
    };
  }

  async getEquipment(): Promise<Equipment[]> {
    return Array.from(this.equipment.values());
  }

  async getEquipmentById(id: string): Promise<Equipment | undefined> {
    return this.equipment.get(id);
  }

  async getEquipmentByArea(area: string): Promise<Equipment[]> {
    return Array.from(this.equipment.values()).filter(eq => eq.area === area);
  }

  async createEquipment(insertEquipment: InsertEquipment): Promise<Equipment> {
    const id = randomUUID();
    const equipment: Equipment = {
      ...insertEquipment,
      id,
      lastUpdate: new Date(),
      metadata: insertEquipment.metadata || {},
      status: insertEquipment.status || 'UP',
      uptime: insertEquipment.uptime || '99.9%',
    };
    this.equipment.set(id, equipment);
    return equipment;
  }

  async updateEquipmentStatus(id: string, status: string): Promise<Equipment | undefined> {
    const equipment = this.equipment.get(id);
    if (equipment) {
      equipment.status = status;
      equipment.lastUpdate = new Date();
      this.equipment.set(id, equipment);
      return equipment;
    }
    return undefined;
  }

  async getAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values()).sort((a, b) => 
      new Date(b.timestamp!).getTime() - new Date(a.timestamp!).getTime()
    );
  }

  async getRecentAlerts(limit: number = 10): Promise<Alert[]> {
    const alerts = await this.getAlerts();
    return alerts.slice(0, limit);
  }

  async getCriticalAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values()).filter(alert => 
      alert.level === 'CRITICAL' && !alert.resolved
    );
  }

  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const alert: Alert = {
      ...insertAlert,
      id,
      timestamp: new Date(),
      resolved: 0,
      whatsappSent: 0,
      equipmentId: insertAlert.equipmentId || null,
      aiAnalysis: insertAlert.aiAnalysis || null,
    };
    this.alerts.set(id, alert);
    return alert;
  }

  async resolveAlert(id: string): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (alert) {
      alert.resolved = 1;
      this.alerts.set(id, alert);
      return alert;
    }
    return undefined;
  }

  async getSystemStats(): Promise<SystemStats | undefined> {
    return this.stats;
  }

  async updateSystemStats(statsUpdate: Partial<SystemStats>): Promise<SystemStats> {
    if (!this.stats) {
      this.stats = {
        id: '1',
        globalAvailability: '0%',
        resolvedIncidents: 0,
        avgResolutionTime: '0m',
        whatsappAlerts: 0,
        lastUpdate: new Date(),
      };
    }
    
    this.stats = { ...this.stats, ...statsUpdate, lastUpdate: new Date() };
    return this.stats;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      role: insertUser.role || 'technician'
    };
    this.users.set(id, user);
    return user;
  }
}

export const storage = new MemStorage();
