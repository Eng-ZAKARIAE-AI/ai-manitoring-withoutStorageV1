import { eventBus, SystemEvents } from './EventBus';
import { circuitBreakers } from './CircuitBreaker';
import { sitaIntegrationService } from './SITAIntegrationService';

interface SystemMetrics {
  current: {
    cpu: number;
    memory: number;
    responseTime: number;
    websocketConnections: number;
  };
  averages: {
    cpu: number;
    memory: number;
  };
  alerts: {
    total: number;
    active: number;
    bySeverity: Record<string, number>;
  };
  circuitBreakers: Record<string, any>;
}

interface MonitoringAlert {
  id: string;
  type: 'performance' | 'error' | 'security' | 'availability';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details: any;
  timestamp: Date;
  resolved: boolean;
}

export class MonitoringService {
  private metrics: SystemMetrics;
  private alerts: MonitoringAlert[] = [];
  private websocketConnections: number = 0;
  private startTime: Date = new Date();

  constructor() {
    this.metrics = {
      current: {
        cpu: 0,
        memory: 0,
        responseTime: 0,
        websocketConnections: 0
      },
      averages: {
        cpu: 0,
        memory: 0
      },
      alerts: {
        total: 0,
        active: 0,
        bySeverity: {}
      },
      circuitBreakers: {}
    };

    this.initializeMonitoring();
    this.setupEventListeners();
  }

  private initializeMonitoring() {
    // Générer des données initiales
    this.updateMetrics();
    
    // Mettre à jour les métriques toutes les 5 secondes
    setInterval(() => {
      this.updateMetrics();
    }, 5000);

    // Générer des alertes aléatoires toutes les 10 secondes
    setInterval(() => {
      this.generateRandomAlert();
    }, 10000);
  }

  private updateMetrics() {
    // Simuler des métriques système réalistes
    const now = Date.now();
    const uptime = now - this.startTime.getTime();
    
    // CPU usage basé sur le temps écoulé (simulation)
    const cpuBase = 20 + Math.sin(uptime / 30000) * 30; // Variation entre 20-50%
    this.metrics.current.cpu = Math.round(cpuBase + Math.random() * 10);
    
    // Memory usage basé sur le temps écoulé
    const memoryBase = 30 + Math.sin(uptime / 45000) * 25; // Variation entre 30-55%
    this.metrics.current.memory = Math.round(memoryBase + Math.random() * 15);
    
    // Response time (généralement bas)
    this.metrics.current.responseTime = Math.round(Math.random() * 50);
    
    // WebSocket connections
    this.metrics.current.websocketConnections = this.websocketConnections;
    
    // Averages (simulation)
    this.metrics.averages.cpu = Math.round(this.metrics.current.cpu * 0.9);
    this.metrics.averages.memory = Math.round(this.metrics.current.memory * 0.95);
    
    // Circuit breakers status
    this.metrics.circuitBreakers = {
      sitaAPI: {
        currentState: circuitBreakers.sitaAPI.getState(),
        ...circuitBreakers.sitaAPI.getMetrics()
      },
      twilioAPI: {
        currentState: circuitBreakers.twilioAPI.getState(),
        ...circuitBreakers.twilioAPI.getMetrics()
      },
      huggingFaceAPI: {
        currentState: circuitBreakers.huggingFaceAPI.getState(),
        ...circuitBreakers.huggingFaceAPI.getMetrics()
      }
    };
    
    // Update alerts summary
    this.updateAlertsSummary();
    
    // Émettre un événement de mise à jour
    eventBus.emitEvent(SystemEvents.METRICS_UPDATED, this.metrics);
  }

  private generateRandomAlert() {
    const alertTypes = ['performance', 'error', 'security', 'availability'];
    const severities = ['low', 'medium', 'high', 'critical'];
    const messages = [
      'High CPU usage detected',
      'Memory usage critical',
      'Network latency increased',
      'Database connection slow',
      'API response time degraded',
      'WebSocket connection lost',
      'SITA integration timeout',
      'Equipment status change detected',
      'System performance improving',
      'Backup process completed'
    ];

    const alert: MonitoringAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: alertTypes[Math.floor(Math.random() * alertTypes.length)] as any,
      severity: severities[Math.floor(Math.random() * severities.length)] as any,
      message: messages[Math.floor(Math.random() * messages.length)],
      details: {
        timestamp: new Date().toISOString(),
        source: 'monitoring-service',
        metrics: { ...this.metrics.current }
      },
      timestamp: new Date(),
      resolved: false
    };

    this.alerts.push(alert);
    this.updateAlertsSummary();
    
    // Émettre un événement d'alerte
    eventBus.emitEvent(SystemEvents.EQUIPMENT_ALERT_CREATED, alert);
  }

  private updateAlertsSummary() {
    const activeAlerts = this.alerts.filter(alert => !alert.resolved);
    const bySeverity: Record<string, number> = {};
    
    activeAlerts.forEach(alert => {
      bySeverity[alert.severity] = (bySeverity[alert.severity] || 0) + 1;
    });

    this.metrics.alerts = {
      total: this.alerts.length,
      active: activeAlerts.length,
      bySeverity
    };
  }

  private setupEventListeners() {
    eventBus.onEvent(SystemEvents.EQUIPMENT_STATUS_CHANGED, (data) => {
      this.recordEquipmentStatusChange(data);
    });

    eventBus.onEvent(SystemEvents.EQUIPMENT_ALERT_CREATED, (data) => {
      this.recordAlertCreated(data);
    });

    eventBus.onEvent(SystemEvents.SITA_DATA_SYNCED, (data) => {
      this.recordSitaDataSync(data);
    });
  }

  public recordWebSocketConnection() {
    this.websocketConnections++;
    this.updateMetrics();
  }

  public recordWebSocketDisconnection() {
    this.websocketConnections = Math.max(0, this.websocketConnections - 1);
    this.updateMetrics();
  }

  public recordWebSocketMessageReceived() {
    // Log message received
  }

  public recordWebSocketMessageSent() {
    // Log message sent
  }

  private recordEquipmentStatusChange(data: any) {
    // Log equipment status change
  }

  private recordAlertCreated(data: any) {
    // Log alert creation
  }

  private recordSitaDataSync(data: any) {
    // Log SITA data sync
  }

  public getMetrics(): SystemMetrics {
    return this.metrics;
  }

  public getAlerts(): MonitoringAlert[] {
    return this.alerts.filter(alert => !alert.resolved);
  }

  public getAllAlerts(): MonitoringAlert[] {
    return this.alerts;
  }

  public resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      this.updateAlertsSummary();
      return true;
    }
    return false;
  }

  public createTestAlert(type: string, severity: string, message: string): MonitoringAlert {
    const alert: MonitoringAlert = {
      id: `test_alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: type as any,
      severity: severity as any,
      message,
      details: {
        timestamp: new Date().toISOString(),
        source: 'test-script',
        metrics: { ...this.metrics.current }
      },
      timestamp: new Date(),
      resolved: false
    };

    this.alerts.push(alert);
    this.updateAlertsSummary();
    
    // Émettre un événement d'alerte
    eventBus.emitEvent(SystemEvents.EQUIPMENT_ALERT_CREATED, alert);
    
    return alert;
  }
}

export const monitoringService = new MonitoringService();
