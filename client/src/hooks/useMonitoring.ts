import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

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

export function useMonitoring() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      console.log('📊 Fetching monitoring metrics...');
      const data = await apiClient.getMonitoringMetrics();
      setMetrics(data);
      setError(null);
      console.log('✅ Monitoring metrics fetched successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch metrics';
      setError(errorMessage);
      console.error('❌ Failed to fetch monitoring metrics:', err);
    }
  };

  const fetchAlerts = async () => {
    try {
      console.log('🚨 Fetching monitoring alerts...');
      const data = await apiClient.getMonitoringAlerts();
      setAlerts(data);
      console.log('✅ Monitoring alerts fetched successfully');
    } catch (err) {
      console.error('❌ Failed to fetch monitoring alerts:', err);
      // Don't set error for alerts as they're not critical
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      try {
        // Fetch initial data
        await Promise.all([
          fetchMetrics(),
          fetchAlerts()
        ]);
      } catch (err) {
        console.error('❌ Failed to initialize monitoring data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();

    // Set up real-time updates
    const metricsInterval = setInterval(fetchMetrics, 5000); // Every 5 seconds
    const alertsInterval = setInterval(fetchAlerts, 10000); // Every 10 seconds

    return () => {
      clearInterval(metricsInterval);
      clearInterval(alertsInterval);
    };
  }, []);

  const resolveAlert = async (alertId: string) => {
    try {
      console.log(`✅ Resolving alert: ${alertId}`);
      await apiClient.resolveAlert(alertId);
      // Refresh alerts after resolving
      await fetchAlerts();
      console.log('✅ Alert resolved successfully');
    } catch (err) {
      console.error('❌ Failed to resolve alert:', err);
      throw err;
    }
  };

  return {
    metrics,
    alerts,
    isLoading,
    error,
    refreshMetrics: fetchMetrics,
    refreshAlerts: fetchAlerts,
    resolveAlert,
  };
}
