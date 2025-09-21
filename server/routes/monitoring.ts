import { Router } from 'express';
import { monitoringService } from '../services/MonitoringService';
import { eventBus } from '../services/EventBus';
import { circuitBreakers } from '../services/CircuitBreaker';

const router = Router();

/**
 * GET /api/monitoring/metrics
 * Obtenir les métriques système actuelles
 */
router.get('/metrics', async (req, res) => {
  try {
    const metrics = monitoringService.getMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching metrics:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

/**
 * GET /api/monitoring/alerts
 * Obtenir les alertes actives
 */
router.get('/alerts', async (req, res) => {
  try {
    const alerts = monitoringService.getAlerts();
    res.json(alerts);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

/**
 * GET /api/monitoring/events
 * Obtenir l'historique des événements
 */
router.get('/events', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const events = eventBus.getEventHistory(limit);
    res.json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

/**
 * GET /api/monitoring/events/stats
 * Obtenir les statistiques des événements
 */
router.get('/events/stats', async (req, res) => {
  try {
    const stats = eventBus.getEventStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching event stats:', error);
    res.status(500).json({ error: 'Failed to fetch event stats' });
  }
});

/**
 * GET /api/monitoring/circuit-breakers
 * Obtenir l'état des circuit breakers
 */
router.get('/circuit-breakers', async (req, res) => {
  try {
    const breakers = Object.entries(circuitBreakers).reduce((acc, [name, breaker]) => {
      acc[name] = {
        state: breaker.getState(),
        metrics: breaker.getMetrics()
      };
      return acc;
    }, {} as Record<string, any>);
    
    res.json(breakers);
  } catch (error) {
    console.error('Error fetching circuit breakers:', error);
    res.status(500).json({ error: 'Failed to fetch circuit breakers' });
  }
});

/**
 * POST /api/monitoring/alerts/:id/resolve
 * Résoudre une alerte
 */
router.post('/alerts/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    const resolved = monitoringService.resolveAlert(id);
    
    if (resolved) {
      res.json({ success: true, message: 'Alert resolved' });
    } else {
      res.status(404).json({ error: 'Alert not found' });
    }
  } catch (error) {
    console.error('Error resolving alert:', error);
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
});

/**
 * GET /api/monitoring/health
 * Vérifier la santé du système
 */
router.get('/health', async (req, res) => {
  try {
    const metrics = monitoringService.getSystemStats();
    const recentMetrics = monitoringService.getRecentMetrics(5);
    
    // Déterminer l'état de santé global
    let healthStatus = 'healthy';
    let issues: string[] = [];

    // Vérifier CPU
    if (metrics.current?.cpu > 90) {
      healthStatus = 'degraded';
      issues.push('High CPU usage');
    }

    // Vérifier mémoire
    if (metrics.current?.memory > 90) {
      healthStatus = 'degraded';
      issues.push('High memory usage');
    }

    // Vérifier les circuit breakers
    Object.entries(metrics.circuitBreakers || {}).forEach(([name, breaker]) => {
      if (breaker.currentState === 'OPEN') {
        healthStatus = 'unhealthy';
        issues.push(`${name} circuit breaker is OPEN`);
      }
    });

    // Vérifier les alertes critiques
    const criticalAlerts = monitoringService.getActiveAlerts().filter(a => a.severity === 'critical');
    if (criticalAlerts.length > 0) {
      healthStatus = 'unhealthy';
      issues.push(`${criticalAlerts.length} critical alerts active`);
    }

    res.json({
      status: healthStatus,
      timestamp: new Date(),
      metrics: {
        cpu: metrics.current?.cpu,
        memory: metrics.current?.memory,
        responseTime: metrics.current?.responseTime,
        websocketConnections: metrics.current?.websocketConnections
      },
      issues,
      uptime: process.uptime()
    });
  } catch (error) {
    console.error('Error checking health:', error);
    res.status(500).json({ 
      status: 'unhealthy',
      error: 'Failed to check system health',
      timestamp: new Date()
    });
  }
});

/**
 * POST /api/monitoring/test-alert
 * Créer une alerte de test (pour les tests)
 */
router.post('/test-alert', async (req, res) => {
  try {
    const { type, severity, message } = req.body;
    
    if (!type || !severity || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: type, severity, message' 
      });
    }

    const alert = monitoringService.createTestAlert(type, severity, message);
    
    res.status(200).json({
      success: true,
      alert,
      message: 'Test alert created successfully'
    });
  } catch (error) {
    console.error('Error creating test alert:', error);
    res.status(500).json({ 
      error: 'Failed to create test alert',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/monitoring/performance
 * Obtenir les métriques de performance détaillées
 */
router.get('/performance', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const metrics = monitoringService.getRecentMetrics(limit);
    
    // Calculer les statistiques
    const cpuValues = metrics.map(m => m.cpu.usage);
    const memoryValues = metrics.map(m => m.memory.percentage);
    const responseTimeValues = metrics.map(m => m.responseTime.average);

    const stats = {
      cpu: {
        current: cpuValues[cpuValues.length - 1] || 0,
        average: cpuValues.reduce((a, b) => a + b, 0) / cpuValues.length || 0,
        min: Math.min(...cpuValues) || 0,
        max: Math.max(...cpuValues) || 0
      },
      memory: {
        current: memoryValues[memoryValues.length - 1] || 0,
        average: memoryValues.reduce((a, b) => a + b, 0) / memoryValues.length || 0,
        min: Math.min(...memoryValues) || 0,
        max: Math.max(...memoryValues) || 0
      },
      responseTime: {
        current: responseTimeValues[responseTimeValues.length - 1] || 0,
        average: responseTimeValues.reduce((a, b) => a + b, 0) / responseTimeValues.length || 0,
        min: Math.min(...responseTimeValues) || 0,
        max: Math.max(...responseTimeValues) || 0
      },
      dataPoints: metrics.length,
      timeRange: {
        start: metrics[0]?.timestamp,
        end: metrics[metrics.length - 1]?.timestamp
      }
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching performance metrics:', error);
    res.status(500).json({ error: 'Failed to fetch performance metrics' });
  }
});

export default router;
