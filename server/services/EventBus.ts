import { EventEmitter } from 'events';

/**
 * EventBus Service - Architecture Event-Driven
 * Gère la communication entre les services via événements
 */
export class EventBus extends EventEmitter {
  private static instance: EventBus;
  private eventHistory: Array<{ event: string; data: any; timestamp: Date }> = [];

  private constructor() {
    super();
    this.setMaxListeners(100); // Support jusqu'à 100 listeners
    this.setupEventLogging();
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  /**
   * Émettre un événement avec logging automatique
   */
  public emitEvent(event: string, data: any): boolean {
    const timestamp = new Date();
    this.eventHistory.push({ event, data, timestamp });
    
    // Limiter l'historique à 1000 événements
    if (this.eventHistory.length > 1000) {
      this.eventHistory = this.eventHistory.slice(-500);
    }

    console.log(`🔔 [EventBus] Emitting: ${event}`, { data, timestamp });
    return this.emit(event, data);
  }

  /**
   * Écouter un événement avec gestion d'erreur
   */
  public onEvent(event: string, handler: (data: any) => void): void {
    this.on(event, async (data) => {
      try {
        await handler(data);
      } catch (error) {
        console.error(`❌ [EventBus] Error in handler for ${event}:`, error);
        // Émettre un événement d'erreur pour monitoring
        this.emitEvent('error.handler', { event, error: error.message, data });
      }
    });
  }

  /**
   * Obtenir l'historique des événements
   */
  public getEventHistory(limit: number = 50): Array<{ event: string; data: any; timestamp: Date }> {
    return this.eventHistory.slice(-limit);
  }

  /**
   * Statistiques des événements
   */
  public getEventStats(): { total: number; byEvent: Record<string, number> } {
    const byEvent: Record<string, number> = {};
    
    this.eventHistory.forEach(({ event }) => {
      byEvent[event] = (byEvent[event] || 0) + 1;
    });

    return {
      total: this.eventHistory.length,
      byEvent
    };
  }

  private setupEventLogging(): void {
    // Log des événements système
    this.on('newListener', (event) => {
      console.log(`👂 [EventBus] New listener registered for: ${event}`);
    });

    this.on('removeListener', (event) => {
      console.log(`👋 [EventBus] Listener removed for: ${event}`);
    });
  }
}

// Types d'événements système
export enum SystemEvents {
  EQUIPMENT_STATUS_CHANGED = 'equipment.status.changed',
  EQUIPMENT_ALERT_CREATED = 'equipment.alert.created',
  SITA_DATA_SYNCED = 'sita.data.synced',
  METRICS_UPDATED = 'metrics.updated',
  SYSTEM_ERROR = 'system.error',
  SITA_CONNECTION_ERROR = 'sita.connection.error'
}

// Instance globale
export const eventBus = EventBus.getInstance();
