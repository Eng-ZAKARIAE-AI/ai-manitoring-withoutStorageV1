import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { aiService } from "./services/aiService";
import { whatsappService } from "./services/whatsappService";
import { insertEquipmentSchema, insertAlertSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  const connectedClients = new Set<WebSocket>();

  wss.on('connection', async (ws) => {
    connectedClients.add(ws);
    console.log('🔌 WebSocket client connected');

    ws.on('close', () => {
      connectedClients.delete(ws);
      console.log('🔌 WebSocket client disconnected');
    });

    // Send initial data
    try {
      sendToClient(ws, 'equipment', await storage.getEquipment());
      sendToClient(ws, 'alerts', await storage.getRecentAlerts(5));
      sendToClient(ws, 'stats', await storage.getSystemStats());
    } catch (error) {
      console.error('❌ Failed to send initial WebSocket data:', error);
    }
  });

  function broadcastToClients(event: string, data: any) {
    const message = JSON.stringify({ event, data });
    connectedClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  async function sendToClient(client: WebSocket, event: string, data: any) {
    if (client.readyState === WebSocket.OPEN) {
      try {
        const resolvedData = await Promise.resolve(data);
        client.send(JSON.stringify({ event, data: resolvedData }));
      } catch (error) {
        console.error(`❌ Failed to send ${event} to WebSocket client:`, error);
      }
    }
  }

  // Equipment routes
  app.get("/api/equipment", async (req, res) => {
    try {
      console.log('📋 Fetching equipment list');
      const equipment = await storage.getEquipment();
      console.log(`✅ Equipment list fetched: ${equipment.length} items`);
      res.json(equipment);
    } catch (error) {
      console.error('❌ Failed to fetch equipment:', error);
      res.status(500).json({ 
        message: "Failed to fetch equipment",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/equipment/:area", async (req, res) => {
    try {
      const { area } = req.params;
      console.log(`📋 Fetching equipment for area: ${area}`);
      const equipment = await storage.getEquipmentByArea(area);
      console.log(`✅ Equipment for ${area}: ${equipment.length} items`);
      res.json(equipment);
    } catch (error) {
      console.error(`❌ Failed to fetch equipment for area ${req.params.area}:`, error);
      res.status(500).json({ 
        message: "Failed to fetch equipment by area",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post("/api/equipment", async (req, res) => {
    try {
      const validatedData = insertEquipmentSchema.parse(req.body);
      console.log(`📝 Creating new equipment: ${validatedData.name}`);
      const equipment = await storage.createEquipment(validatedData);

      broadcastToClients('equipment_created', equipment);
      console.log(`✅ Equipment created: ${equipment.name}`);
      res.status(201).json(equipment);
    } catch (error) {
      if (error && typeof error === 'object' && 'errors' in error) {
        console.error('❌ Equipment validation error:', (error as any).errors);
        res.status(400).json({ message: "Invalid equipment data", errors: (error as any).errors });
      } else {
        console.error('❌ Failed to create equipment:', error);
        res.status(500).json({ 
          message: "Failed to create equipment",
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  app.put("/api/equipment/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      console.log(`🔄 Updating equipment ${id} status to: ${status}`);
      const equipment = await storage.updateEquipmentStatus(id, status);
      
      if (!equipment) {
        console.warn(`⚠️ Equipment not found: ${id}`);
        return res.status(404).json({ message: "Equipment not found" });
      }

      // Create alert for status changes
      if (status === 'DOWN' || status === 'OFFLINE') {
        const alertLevel = equipment.type === 'BGR' || equipment.area === 'BOARDING' ? 'CRITICAL' : 'MAJOR';
        console.log(`🚨 Creating ${alertLevel} alert for equipment: ${equipment.name}`);
        
        const alert = await storage.createAlert({
          equipmentId: id,
          level: alertLevel,
          message: `${equipment.name} est ${status} - ${equipment.location}`,
        });

        try {
          // AI analysis
          console.log(`🤖 Starting AI analysis for: ${equipment.name}`);
          const aiAnalysis = await aiService.analyzeIncident(equipment.name, status);
          alert.aiAnalysis = aiAnalysis.recommendation;
          console.log(`✅ AI analysis completed for: ${equipment.name}`);

          // Send WhatsApp alert for critical incidents
          if (alertLevel === 'CRITICAL') {
            console.log(`📱 Sending WhatsApp alert for critical incident: ${equipment.name}`);
            const whatsappResult = await whatsappService.sendCriticalAlert(equipment.name, alert.message);
            
            if (whatsappResult.success) {
              alert.whatsappSent = 1;
              console.log(`✅ WhatsApp alert sent successfully for: ${equipment.name}`);
            } else {
              console.error(`❌ WhatsApp alert failed for: ${equipment.name}:`, whatsappResult.error);
            }
          }
        } catch (aiError) {
          console.error(`❌ AI analysis or WhatsApp alert failed for ${equipment.name}:`, aiError);
          // Continue with the alert creation even if AI/WhatsApp fails
        }

        broadcastToClients('new_alert', alert);
      }

      broadcastToClients('equipment_updated', equipment);
      console.log(`✅ Equipment status updated: ${equipment.name} -> ${status}`);
      res.json(equipment);
    } catch (error) {
      console.error(`❌ Failed to update equipment status for ${req.params.id}:`, error);
      res.status(500).json({ 
        message: "Failed to update equipment status",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Alert routes
  app.get("/api/alerts", async (req, res) => {
    try {
      console.log('📋 Fetching all alerts');
      const alerts = await storage.getAlerts();
      console.log(`✅ Alerts fetched: ${alerts.length} items`);
      res.json(alerts);
    } catch (error) {
      console.error('❌ Failed to fetch alerts:', error);
      res.status(500).json({ 
        message: "Failed to fetch alerts",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/alerts/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      console.log(`📋 Fetching recent alerts (limit: ${limit})`);
      const alerts = await storage.getRecentAlerts(limit);
      console.log(`✅ Recent alerts fetched: ${alerts.length} items`);
      res.json(alerts);
    } catch (error) {
      console.error('❌ Failed to fetch recent alerts:', error);
      res.status(500).json({ 
        message: "Failed to fetch recent alerts",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/alerts/critical", async (req, res) => {
    try {
      console.log('📋 Fetching critical alerts');
      const alerts = await storage.getCriticalAlerts();
      console.log(`✅ Critical alerts fetched: ${alerts.length} items`);
      res.json(alerts);
    } catch (error) {
      console.error('❌ Failed to fetch critical alerts:', error);
      res.status(500).json({ 
        message: "Failed to fetch critical alerts",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const validatedData = insertAlertSchema.parse(req.body);
      console.log(`📝 Creating new alert for equipment: ${validatedData.equipmentId}`);
      const alert = await storage.createAlert(validatedData);

      broadcastToClients('new_alert', alert);
      console.log(`✅ Alert created: ${alert.id}`);
      res.status(201).json(alert);
    } catch (error) {
      if (error && typeof error === 'object' && 'errors' in error) {
        console.error('❌ Alert validation error:', (error as any).errors);
        res.status(400).json({ message: "Invalid alert data", errors: (error as any).errors });
      } else {
        console.error('❌ Failed to create alert:', error);
        res.status(500).json({ 
          message: "Failed to create alert",
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
  });

  app.put("/api/alerts/:id/resolve", async (req, res) => {
    try {
      const { id } = req.params;
      console.log(`✅ Resolving alert: ${id}`);
      const alert = await storage.resolveAlert(id);

      if (!alert) {
        console.warn(`⚠️ Alert not found: ${id}`);
        return res.status(404).json({ message: "Alert not found" });
      }

      broadcastToClients('alert_resolved', alert);
      console.log(`✅ Alert resolved: ${id}`);
      res.json(alert);
    } catch (error) {
      console.error(`❌ Failed to resolve alert ${req.params.id}:`, error);
      res.status(500).json({ 
        message: "Failed to resolve alert",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // AI Analysis routes
  app.post("/api/ai/analyze", async (req, res) => {
    try {
      const { equipmentName, status, logs } = req.body;
      
      if (!equipmentName || !status) {
        return res.status(400).json({ 
          message: "equipmentName and status are required" 
        });
      }
      
      console.log(`🤖 AI analysis requested for: ${equipmentName} (${status})`);
      const analysis = await aiService.analyzeIncident(equipmentName, status, logs);
      console.log(`✅ AI analysis completed for: ${equipmentName}`);
      
      res.json(analysis);
    } catch (error) {
      console.error('❌ AI analysis failed:', error);
      res.status(500).json({ 
        message: "Failed to perform AI analysis",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/ai/predictions", async (req, res) => {
    try {
      console.log('🔮 Fetching AI predictions');
      const analysis = await aiService.getPredictiveAnalysis();
      console.log('✅ AI predictions fetched successfully');
      res.json(analysis);
    } catch (error) {
      console.error('❌ Failed to get AI predictions:', error);
      res.status(500).json({ 
        message: "Failed to get AI predictions",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/ai/status", async (req, res) => {
    try {
      console.log('🔍 Checking AI service status');
      const isValid = await aiService.validateAPIKey();
      res.json({ 
        status: isValid ? 'operational' : 'error',
        message: isValid ? 'AI service is operational' : 'AI service has issues',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('❌ AI status check failed:', error);
      res.status(500).json({ 
        status: 'error',
        message: 'Failed to check AI service status',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // System stats routes
  app.get("/api/stats", async (req, res) => {
    try {
      console.log('📊 Fetching system stats');
      const stats = await storage.getSystemStats();
      console.log('✅ System stats fetched successfully');
      res.json(stats);
    } catch (error) {
      console.error('❌ Failed to fetch system stats:', error);
      res.status(500).json({ 
        message: "Failed to fetch system stats",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // WhatsApp routes
  app.post("/api/whatsapp/test", async (req, res) => {
    try {
      console.log('🧪 Testing WhatsApp connection');
      const result = await whatsappService.testConnection();
      console.log(`✅ WhatsApp test completed: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      res.json(result);
    } catch (error) {
      console.error('❌ WhatsApp test failed:', error);
      res.status(500).json({ 
        success: false,
        message: "Failed to test WhatsApp connection",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post("/api/whatsapp/alert", async (req, res) => {
    try {
      const { equipmentName, message, alertLevel } = req.body;
      
      if (!equipmentName || !message) {
        return res.status(400).json({ 
          message: "equipmentName and message are required" 
        });
      }
      
      console.log(`📱 Sending WhatsApp alert for: ${equipmentName}`);
      const result = await whatsappService.sendAlert({
        to: '',
        message,
        equipmentName,
        alertLevel,
      });
      
      console.log(`✅ WhatsApp alert result: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      res.json(result);
    } catch (error) {
      console.error('❌ Failed to send WhatsApp alert:', error);
      res.status(500).json({ 
        success: false,
        message: "Failed to send WhatsApp alert",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/whatsapp/status", async (req, res) => {
    try {
      console.log('📱 Checking WhatsApp service status');
      const status = whatsappService.getServiceStatus();
      const isValid = await whatsappService.validateCredentials();
      
      res.json({
        ...status,
        credentialsValid: isValid,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('❌ WhatsApp status check failed:', error);
      res.status(500).json({ 
        configured: false,
        credentialsValid: false,
        message: 'Failed to check WhatsApp service status',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", async (req, res) => {
    try {
      console.log('🏥 Health check requested');
      
      const [aiStatus, whatsappStatus] = await Promise.allSettled([
        aiService.validateAPIKey(),
        whatsappService.validateCredentials()
      ]);
      
      const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          ai: {
            status: aiStatus.status === 'fulfilled' && aiStatus.value ? 'operational' : 'error',
            message: aiStatus.status === 'fulfilled' ? 'AI service operational' : 'AI service error'
          },
          whatsapp: {
            status: whatsappStatus.status === 'fulfilled' && whatsappStatus.value ? 'operational' : 'error',
            message: whatsappStatus.status === 'fulfilled' ? 'WhatsApp service operational' : 'WhatsApp service error'
          }
        }
      };
      
      const allHealthy = health.services.ai.status === 'operational' && 
                        health.services.whatsapp.status === 'operational';
      
      health.status = allHealthy ? 'healthy' : 'degraded';
      
      console.log(`✅ Health check completed: ${health.status}`);
      res.json(health);
    } catch (error) {
      console.error('❌ Health check failed:', error);
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        message: 'Health check failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Equipment status monitoring (real-time updates)
  setInterval(async () => {
    try {
      const equipment = await storage.getEquipment();
      if (equipment.length > 0) {
        // Only update if there are actual status changes (not random simulation)
        // This would typically be replaced with real equipment monitoring
        console.log(`📊 Equipment status check: ${equipment.length} items monitored`);
      }
    } catch (error) {
      console.error('❌ Equipment status monitoring failed:', error);
    }
  }, 30000); // Every 30 seconds

  return httpServer;
}
