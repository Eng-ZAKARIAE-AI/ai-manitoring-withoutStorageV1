import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { circuitBreakers } from './CircuitBreaker';
import { eventBus, SystemEvents } from './EventBus';

/**
 * Interface pour les données SITA EAM
 */
export interface SITAEquipment {
  id: string;
  name: string;
  type: string;
  location: string;
  status: 'operational' | 'faulty' | 'maintenance' | 'offline';
  lastUpdate: string;
  uptime: string;
  metadata?: Record<string, any>;
}

export interface SITAEvent {
  id: string;
  equipmentId: string;
  type: 'alert' | 'maintenance' | 'status_change';
  severity: 'critical' | 'major' | 'minor' | 'info';
  message: string;
  timestamp: string;
  resolved: boolean;
}

export interface SITAAuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

/**
 * Service d'intégration SITA EAM
 * Gère l'authentification, la synchronisation et la gestion d'erreurs
 */
export class SITAIntegrationService {
  private axiosInstance: AxiosInstance;
  private accessToken?: string;
  private refreshToken?: string;
  private tokenExpiry?: Date;
  private isAuthenticating: boolean = false;
  private syncInterval?: NodeJS.Timeout;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: process.env.SITA_API_BASE_URL || 'https://api.sita.aero',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AeroGuard/1.0.0'
      }
    });

    this.setupInterceptors();
  }

  /**
   * Configuration des intercepteurs Axios
   */
  private setupInterceptors(): void {
    // Intercepteur pour ajouter le token d'authentification
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        if (this.needsTokenRefresh()) {
          await this.refreshAccessToken();
        }
        
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Intercepteur pour gérer les erreurs d'authentification
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401 && !error.config._retry) {
          error.config._retry = true;
          await this.refreshAccessToken();
          return this.axiosInstance.request(error.config);
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Authentification initiale
   */
  async authenticate(): Promise<boolean> {
    if (this.isAuthenticating) {
      return false; // Éviter les authentifications multiples
    }

    this.isAuthenticating = true;

    try {
      const response = await circuitBreakers.sitaAPI.execute(async () => {
        return this.axiosInstance.post<SITAAuthResponse>('/auth/token', {
          client_id: process.env.SITA_CLIENT_ID,
          client_secret: process.env.SITA_CLIENT_SECRET,
          grant_type: 'client_credentials'
        });
      });

      this.accessToken = response.data.access_token;
      this.refreshToken = response.data.refresh_token;
      this.tokenExpiry = new Date(Date.now() + (response.data.expires_in * 1000));

      console.log('✅ [SITA] Authentication successful');
      eventBus.emitEvent(SystemEvents.SITA_AUTH_REFRESHED, { timestamp: new Date() });
      
      return true;
    } catch (error) {
      console.error('❌ [SITA] Authentication failed:', error);
      eventBus.emitEvent(SystemEvents.SITA_CONNECTION_ERROR, { 
        error: 'Authentication failed', 
        details: error 
      });
      return false;
    } finally {
      this.isAuthenticating = false;
    }
  }

  /**
   * Rafraîchir le token d'accès
   */
  private async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) {
      await this.authenticate();
      return;
    }

    try {
      const response = await this.axiosInstance.post<SITAAuthResponse>('/auth/refresh', {
        refresh_token: this.refreshToken
      });

      this.accessToken = response.data.access_token;
      this.refreshToken = response.data.refresh_token;
      this.tokenExpiry = new Date(Date.now() + (response.data.expires_in * 1000));

      console.log('🔄 [SITA] Token refreshed');
      eventBus.emitEvent(SystemEvents.SITA_AUTH_REFRESHED, { timestamp: new Date() });
    } catch (error) {
      console.error('❌ [SITA] Token refresh failed:', error);
      // Réauthentification complète
      await this.authenticate();
    }
  }

  /**
   * Vérifier si le token doit être rafraîchi
   */
  private needsTokenRefresh(): boolean {
    if (!this.tokenExpiry) return true;
    
    // Rafraîchir 5 minutes avant expiration
    const refreshThreshold = new Date(this.tokenExpiry.getTime() - (5 * 60 * 1000));
    return new Date() >= refreshThreshold;
  }

  /**
   * Récupérer la liste des équipements
   */
  async getEquipment(): Promise<SITAEquipment[]> {
    try {
      const response = await circuitBreakers.sitaAPI.execute(async () => {
        return this.axiosInstance.get<SITAEquipment[]>('/assets/equipment');
      });

      console.log(`📊 [SITA] Retrieved ${response.data.length} equipment items`);
      return response.data;
    } catch (error) {
      console.error('❌ [SITA] Failed to get equipment:', error);
      throw error;
    }
  }

  /**
   * Récupérer les événements récents
   */
  async getEvents(limit: number = 100): Promise<SITAEvent[]> {
    try {
      const response = await circuitBreakers.sitaAPI.execute(async () => {
        return this.axiosInstance.get<SITAEvent[]>(`/events?limit=${limit}`);
      });

      console.log(`📋 [SITA] Retrieved ${response.data.length} events`);
      return response.data;
    } catch (error) {
      console.error('❌ [SITA] Failed to get events:', error);
      throw error;
    }
  }

  /**
   * Récupérer le statut d'un équipement spécifique
   */
  async getEquipmentStatus(equipmentId: string): Promise<SITAEquipment> {
    try {
      const response = await circuitBreakers.sitaAPI.execute(async () => {
        return this.axiosInstance.get<SITAEquipment>(`/assets/equipment/${equipmentId}`);
      });

      return response.data;
    } catch (error) {
      console.error(`❌ [SITA] Failed to get equipment status for ${equipmentId}:`, error);
      throw error;
    }
  }

  /**
   * Créer un ticket de maintenance
   */
  async createMaintenanceTicket(equipmentId: string, description: string, priority: 'low' | 'medium' | 'high' | 'critical'): Promise<string> {
    try {
      const response = await circuitBreakers.sitaAPI.execute(async () => {
        return this.axiosInstance.post('/maintenance/tickets', {
          equipment_id: equipmentId,
          description,
          priority,
          created_by: 'AeroGuard',
          source: 'ai_monitoring'
        });
      });

      const ticketId = response.data.ticket_id;
      console.log(`🎫 [SITA] Created maintenance ticket: ${ticketId}`);
      return ticketId;
    } catch (error) {
      console.error('❌ [SITA] Failed to create maintenance ticket:', error);
      throw error;
    }
  }

  /**
   * Synchronisation automatique des données
   */
  startAutoSync(intervalMinutes: number = 5): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    this.syncInterval = setInterval(async () => {
      try {
        await this.syncData();
      } catch (error) {
        console.error('❌ [SITA] Auto sync failed:', error);
      }
    }, intervalMinutes * 60 * 1000);

    console.log(`🔄 [SITA] Auto sync started (${intervalMinutes} minutes interval)`);
  }

  /**
   * Synchronisation manuelle des données
   */
  async syncData(): Promise<void> {
    try {
      const [equipment, events] = await Promise.all([
        this.getEquipment(),
        this.getEvents()
      ]);

      // Émettre les événements de synchronisation
      eventBus.emitEvent(SystemEvents.SITA_DATA_SYNCED, {
        equipmentCount: equipment.length,
        eventsCount: events.length,
        timestamp: new Date()
      });

      console.log(`✅ [SITA] Data sync completed: ${equipment.length} equipment, ${events.length} events`);
    } catch (error) {
      console.error('❌ [SITA] Data sync failed:', error);
      eventBus.emitEvent(SystemEvents.SITA_CONNECTION_ERROR, {
        error: 'Data sync failed',
        details: error
      });
      throw error;
    }
  }

  /**
   * Arrêter la synchronisation automatique
   */
  stopAutoSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = undefined;
      console.log('⏹️ [SITA] Auto sync stopped');
    }
  }

  /**
   * Vérifier la santé de la connexion
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; details: any }> {
    try {
      const response = await this.axiosInstance.get('/health');
      return {
        status: 'healthy',
        details: {
          responseTime: response.headers['x-response-time'],
          timestamp: new Date()
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        details: {
          error: error.message,
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Obtenir les métriques de performance
   */
  getMetrics(): any {
    const sitaMetrics = circuitBreakers.sitaAPI.getMetrics();
    return {
      authentication: {
        hasToken: !!this.accessToken,
        tokenExpiry: this.tokenExpiry,
        isAuthenticating: this.isAuthenticating
      },
      circuitBreaker: sitaMetrics,
      autoSync: {
        isActive: !!this.syncInterval
      }
    };
  }
}

// Instance globale
export const sitaIntegrationService = new SITAIntegrationService();
