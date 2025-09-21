import axios, { AxiosInstance, AxiosResponse } from 'axios';

export interface SitaEamConfig {
  baseUrl: string;
  apiKey?: string;
  username?: string;
  password?: string;
  timeout: number;
}

export interface SitaEamEquipment {
  id: string;
  name: string;
  type: string;
  area: string;
  location: string;
  status: 'UP' | 'DOWN' | 'WARNING' | 'OFFLINE';
  uptime: string;
  lastUpdate: string;
  metadata: Record<string, any>;
}

export interface SitaEamAlert {
  id: string;
  equipmentId: string;
  level: 'CRITICAL' | 'MAJOR' | 'MINOR';
  message: string;
  timestamp: string;
  resolved: boolean;
}

export class SitaEamService {
  private client: AxiosInstance;
  private config: SitaEamConfig;

  constructor(config: SitaEamConfig) {
    this.config = config;
    
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AeroGuard-AI-Monitor/1.0',
      },
    });

    // Add authentication if provided
    if (config.apiKey) {
      this.client.defaults.headers.common['Authorization'] = `Bearer ${config.apiKey}`;
    } else if (config.username && config.password) {
      this.client.defaults.auth = {
        username: config.username,
        password: config.password,
      };
    }

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        console.log(`🔗 SITA EAM Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('❌ SITA EAM Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        console.log(`✅ SITA EAM Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('❌ SITA EAM Response Error:', error.response?.status, error.message);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Fetch equipment status from SITA EAM dashboard
   */
  async getEquipmentStatus(area?: string, type?: string): Promise<SitaEamEquipment[]> {
    try {
      const params: Record<string, any> = {};
      if (area) params.area = area;
      if (type) params.type = type;

      const response = await this.client.get('/api/equipment/status', { params });
      return this.transformEquipmentData(response.data);
    } catch (error) {
      console.error('❌ Failed to fetch SITA EAM equipment status:', error);
      throw new Error(`SITA EAM equipment status fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Fetch alerts from SITA EAM dashboard
   */
  async getAlerts(limit?: number): Promise<SitaEamAlert[]> {
    try {
      const params: Record<string, any> = {};
      if (limit) params.limit = limit;

      const response = await this.client.get('/api/alerts', { params });
      return this.transformAlertData(response.data);
    } catch (error) {
      console.error('❌ Failed to fetch SITA EAM alerts:', error);
      throw new Error(`SITA EAM alerts fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Send equipment status update to SITA EAM
   */
  async updateEquipmentStatus(equipmentId: string, status: string, metadata?: Record<string, any>): Promise<boolean> {
    try {
      const payload = {
        equipmentId,
        status,
        timestamp: new Date().toISOString(),
        metadata: metadata || {},
      };

      await this.client.post('/api/equipment/status', payload);
      console.log(`✅ SITA EAM equipment status updated: ${equipmentId} -> ${status}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to update SITA EAM equipment status:', error);
      throw new Error(`SITA EAM equipment status update failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Send alert to SITA EAM dashboard
   */
  async sendAlert(alert: Omit<SitaEamAlert, 'id' | 'timestamp'>): Promise<boolean> {
    try {
      const payload = {
        ...alert,
        timestamp: new Date().toISOString(),
      };

      await this.client.post('/api/alerts', payload);
      console.log(`✅ Alert sent to SITA EAM: ${alert.message}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send alert to SITA EAM:', error);
      throw new Error(`SITA EAM alert send failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Test connection to SITA EAM dashboard
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      console.log('✅ SITA EAM connection test successful');
      return response.status === 200;
    } catch (error) {
      console.error('❌ SITA EAM connection test failed:', error);
      return false;
    }
  }

  /**
   * Transform SITA EAM data to our internal format
   */
  private transformEquipmentData(data: any[]): SitaEamEquipment[] {
    return data.map(item => ({
      id: item.id || item.equipmentId,
      name: item.name || item.equipmentName,
      type: item.type || item.equipmentType,
      area: item.area || item.location,
      location: item.location || item.area,
      status: this.normalizeStatus(item.status),
      uptime: item.uptime || '99.9%',
      lastUpdate: item.lastUpdate || item.timestamp || new Date().toISOString(),
      metadata: item.metadata || {},
    }));
  }

  /**
   * Transform SITA EAM alert data to our internal format
   */
  private transformAlertData(data: any[]): SitaEamAlert[] {
    return data.map(item => ({
      id: item.id || item.alertId,
      equipmentId: item.equipmentId || item.equipment_id,
      level: this.normalizeAlertLevel(item.level || item.severity),
      message: item.message || item.description,
      timestamp: item.timestamp || item.createdAt,
      resolved: item.resolved || false,
    }));
  }

  /**
   * Normalize status values to our standard format
   */
  private normalizeStatus(status: string): 'UP' | 'DOWN' | 'WARNING' | 'OFFLINE' {
    const normalized = status?.toUpperCase();
    
    switch (normalized) {
      case 'UP':
      case 'ONLINE':
      case 'OPERATIONAL':
        return 'UP';
      case 'DOWN':
      case 'OFFLINE':
      case 'FAILED':
      case 'ERROR':
        return 'DOWN';
      case 'WARNING':
      case 'DEGRADED':
      case 'ATTENTION':
        return 'WARNING';
      case 'OFFLINE':
      case 'DISCONNECTED':
      case 'MAINTENANCE':
        return 'OFFLINE';
      default:
        return 'OFFLINE';
    }
  }

  /**
   * Normalize alert level values to our standard format
   */
  private normalizeAlertLevel(level: string): 'CRITICAL' | 'MAJOR' | 'MINOR' {
    const normalized = level?.toUpperCase();
    
    switch (normalized) {
      case 'CRITICAL':
      case 'HIGH':
      case 'SEVERE':
        return 'CRITICAL';
      case 'MAJOR':
      case 'MEDIUM':
      case 'MODERATE':
        return 'MAJOR';
      case 'MINOR':
      case 'LOW':
      case 'INFO':
        return 'MINOR';
      default:
        return 'MINOR';
    }
  }
}

// Default configuration for SITA EAM
export const defaultSitaEamConfig: SitaEamConfig = {
  baseUrl: 'https://prd-eam.dashboard.sita.aero/ndr/desktop',
  timeout: 30000, // 30 seconds
};

// Create default service instance
export const sitaEamService = new SitaEamService(defaultSitaEamConfig);
