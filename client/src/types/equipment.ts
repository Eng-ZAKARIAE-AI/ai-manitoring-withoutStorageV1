export interface Equipment {
  id: string;
  name: string;
  type: 'ATB' | 'BTB' | 'MSR' | 'BGR' | 'DCP' | 'PC';
  area: 'CHECK_IN' | 'BOARDING' | 'BACKOFFICE';
  location: string;
  status: 'UP' | 'DOWN' | 'WARNING' | 'OFFLINE';
  uptime: string;
  lastUpdate: Date;
  metadata?: Record<string, any>;
}

export interface Alert {
  id: string;
  equipmentId?: string;
  level: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'RESOLVED';
  message: string;
  timestamp: Date;
  resolved: number;
  whatsappSent: number;
  aiAnalysis?: string;
}

export interface SystemStats {
  id: string;
  globalAvailability: string;
  resolvedIncidents: number;
  avgResolutionTime: string;
  whatsappAlerts: number;
  lastUpdate: Date;
}

export interface WebSocketMessage {
  event: string;
  data: any;
}
