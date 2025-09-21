import { db } from './database';
import { equipment, alerts, systemStats, users } from '@shared/schema';
import { eq, desc, and, or, like } from 'drizzle-orm';
import { type Equipment, type InsertEquipment, type Alert, type InsertAlert, type SystemStats, type User, type InsertUser } from '@shared/schema';
import { randomUUID } from 'crypto';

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

export class PostgresStorage implements IStorage {
  // Equipment operations
  async getEquipment(): Promise<Equipment[]> {
    try {
      const result = await db.select().from(equipment).orderBy(equipment.name);
      console.log(`📦 Fetched ${result.length} equipment records from PostgreSQL`);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch equipment:', error);
      throw error;
    }
  }

  async getEquipmentById(id: string): Promise<Equipment | undefined> {
    try {
      const result = await db.select().from(equipment).where(eq(equipment.id, id)).limit(1);
      return result[0];
    } catch (error) {
      console.error(`❌ Failed to fetch equipment ${id}:`, error);
      throw error;
    }
  }

  async getEquipmentByArea(area: string): Promise<Equipment[]> {
    try {
      const result = await db.select().from(equipment).where(eq(equipment.area, area));
      console.log(`📦 Fetched ${result.length} equipment records for area ${area}`);
      return result;
    } catch (error) {
      console.error(`❌ Failed to fetch equipment for area ${area}:`, error);
      throw error;
    }
  }

  async createEquipment(insertEquipment: InsertEquipment): Promise<Equipment> {
    try {
      const id = randomUUID();
      const newEquipment: Equipment = {
        ...insertEquipment,
        id,
        lastUpdate: new Date(),
        metadata: insertEquipment.metadata || {},
        status: insertEquipment.status || 'UP',
        uptime: insertEquipment.uptime || '99.9%',
      };
      
      await db.insert(equipment).values(newEquipment);
      console.log(`✅ Created equipment: ${newEquipment.name} (${id})`);
      return newEquipment;
    } catch (error) {
      console.error('❌ Failed to create equipment:', error);
      throw error;
    }
  }

  async updateEquipmentStatus(id: string, status: string): Promise<Equipment | undefined> {
    try {
      const updatedEquipment = await db
        .update(equipment)
        .set({ 
          status, 
          lastUpdate: new Date() 
        })
        .where(eq(equipment.id, id))
        .returning();
      
      if (updatedEquipment.length > 0) {
        console.log(`✅ Updated equipment ${id} status to ${status}`);
        return updatedEquipment[0];
      }
      return undefined;
    } catch (error) {
      console.error(`❌ Failed to update equipment ${id} status:`, error);
      throw error;
    }
  }

  // Alert operations
  async getAlerts(): Promise<Alert[]> {
    try {
      const result = await db
        .select()
        .from(alerts)
        .orderBy(desc(alerts.timestamp));
      console.log(`🚨 Fetched ${result.length} alerts from PostgreSQL`);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch alerts:', error);
      throw error;
    }
  }

  async getRecentAlerts(limit: number = 10): Promise<Alert[]> {
    try {
      const result = await db
        .select()
        .from(alerts)
        .orderBy(desc(alerts.timestamp))
        .limit(limit);
      console.log(`🚨 Fetched ${result.length} recent alerts from PostgreSQL`);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch recent alerts:', error);
      throw error;
    }
  }

  async getCriticalAlerts(): Promise<Alert[]> {
    try {
      const result = await db
        .select()
        .from(alerts)
        .where(and(
          eq(alerts.level, 'CRITICAL'),
          eq(alerts.resolved, 0)
        ))
        .orderBy(desc(alerts.timestamp));
      console.log(`🚨 Fetched ${result.length} critical alerts from PostgreSQL`);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch critical alerts:', error);
      throw error;
    }
  }

  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    try {
      const id = randomUUID();
      const newAlert: Alert = {
        ...insertAlert,
        id,
        timestamp: new Date(),
        resolved: 0,
        whatsappSent: 0,
        equipmentId: insertAlert.equipmentId || null,
        aiAnalysis: insertAlert.aiAnalysis || null,
      };
      
      await db.insert(alerts).values(newAlert);
      console.log(`✅ Created alert: ${newAlert.message} (${id})`);
      return newAlert;
    } catch (error) {
      console.error('❌ Failed to create alert:', error);
      throw error;
    }
  }

  async resolveAlert(id: string): Promise<Alert | undefined> {
    try {
      const updatedAlert = await db
        .update(alerts)
        .set({ resolved: 1 })
        .where(eq(alerts.id, id))
        .returning();
      
      if (updatedAlert.length > 0) {
        console.log(`✅ Resolved alert: ${id}`);
        return updatedAlert[0];
      }
      return undefined;
    } catch (error) {
      console.error(`❌ Failed to resolve alert ${id}:`, error);
      throw error;
    }
  }

  // System stats operations
  async getSystemStats(): Promise<SystemStats | undefined> {
    try {
      const result = await db.select().from(systemStats).limit(1);
      return result[0];
    } catch (error) {
      console.error('❌ Failed to fetch system stats:', error);
      throw error;
    }
  }

  async updateSystemStats(statsUpdate: Partial<SystemStats>): Promise<SystemStats> {
    try {
      const existingStats = await this.getSystemStats();
      
      if (!existingStats) {
        // Create new stats record
        const newStats: SystemStats = {
          id: randomUUID(),
          globalAvailability: '0%',
          resolvedIncidents: 0,
          avgResolutionTime: '0m',
          whatsappAlerts: 0,
          lastUpdate: new Date(),
          ...statsUpdate
        };
        
        await db.insert(systemStats).values(newStats);
        console.log('✅ Created new system stats record');
        return newStats;
      } else {
        // Update existing stats
        const updatedStats = await db
          .update(systemStats)
          .set({ 
            ...statsUpdate, 
            lastUpdate: new Date() 
          })
          .where(eq(systemStats.id, existingStats.id))
          .returning();
        
        console.log('✅ Updated system stats');
        return updatedStats[0];
      }
    } catch (error) {
      console.error('❌ Failed to update system stats:', error);
      throw error;
    }
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return result[0];
    } catch (error) {
      console.error(`❌ Failed to fetch user ${id}:`, error);
      throw error;
    }
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    try {
      const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
      return result[0];
    } catch (error) {
      console.error(`❌ Failed to fetch user by username ${username}:`, error);
      throw error;
    }
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    try {
      const id = randomUUID();
      const newUser: User = {
        ...insertUser,
        id,
        role: insertUser.role || 'technician',
        createdAt: new Date()
      };
      
      await db.insert(users).values(newUser);
      console.log(`✅ Created user: ${newUser.username} (${id})`);
      return newUser;
    } catch (error) {
      console.error('❌ Failed to create user:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const postgresStorage = new PostgresStorage();

