import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { postgresStorage as storage } from "./storage-postgres";
import { checkDatabaseConnection } from "./database";
import { aiService } from "./services/aiService";
import { whatsappService } from "./services/whatsappService";
import { sitaEamService } from "./services/sitaEamService";
import { insertEquipmentSchema, insertAlertSchema } from "@shared/schema";
import monitoringRoutes from "./routes/monitoring";
import { monitoringService } from "./services/MonitoringService";
import { eventBus, SystemEvents } from "./services/EventBus";

export async function registerRoutes(app: Express): Promise<Server> {
  // Check database connection on startup
  const dbConnected = await checkDatabaseConnection();
  if (!dbConnected) {
    console.warn('⚠️ Database connection failed, but continuing with in-memory fallback');
  }

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  const connectedClients = new Set<WebSocket>();

  wss.on('connection', async (ws) => {
    connectedClients.add(ws);
    console.log(`🔌 WebSocket client connected. Total clients: ${connectedClients.size}`);
    
    // Enregistrer la connexion WebSocket
    monitoringService.recordWebSocketConnection();

    ws.on('close', () => {
      connectedClients.delete(ws);
      console.log(`🔌 WebSocket client disconnected. Total clients: ${connectedClients.size}`);
      
      // Enregistrer la déconnexion WebSocket
      monitoringService.recordWebSocketDisconnection();
    });

    ws.on('message', (message) => {
      // Enregistrer les messages reçus
      monitoringService.recordWebSocketMessageReceived();
    });

    // Send initial data
    try {
      console.log('📤 Sending initial WebSocket data to new client');
      const initialEquipment = await storage.getEquipment();
      const initialAlerts = await storage.getRecentAlerts(5);
      const initialStats = await storage.getSystemStats();
      
      console.log(`📋 Initial data: ${initialEquipment.length} equipment, ${initialAlerts.length} alerts, stats: ${!!initialStats}`);
      
      sendToClient(ws, 'equipment', initialEquipment);
      sendToClient(ws, 'alerts', initialAlerts);
      sendToClient(ws, 'stats', initialStats);
      
      console.log('✅ Initial WebSocket data sent successfully');
    } catch (error) {
      console.error('❌ Failed to send initial WebSocket data:', error);
    }
  });

  function broadcastToClients(event: string, data: any) {
    const message = JSON.stringify({ event, data });
    const clientCount = connectedClients.size;
    
    console.log(`📡 Broadcasting ${event} to ${clientCount} WebSocket clients`);
    
    let sentCount = 0;
    connectedClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
          sentCount++;
          // Enregistrer les messages envoyés
          monitoringService.recordWebSocketMessageSent();
        } catch (error) {
          console.error(`❌ Failed to send ${event} to WebSocket client:`, error);
        }
      }
    });
    
    console.log(`✅ Successfully sent ${event} to ${sentCount}/${clientCount} clients`);
  }

  async function sendToClient(client: WebSocket, event: string, data: any) {
    if (client.readyState === WebSocket.OPEN) {
      try {
        const resolvedData = await Promise.resolve(data);
        const message = JSON.stringify({ event, data: resolvedData });
        client.send(message);
        console.log(`📤 Sent ${event} to individual client`);
      } catch (error) {
        console.error(`❌ Failed to send ${event} to WebSocket client:`, error);
      }
    } else {
      console.warn(`⚠️ WebSocket client not ready for ${event}. State: ${client.readyState}`);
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

  // EAM Dashboard Integration API
  app.post("/api/eam/webhook", async (req, res) => {
    try {
      const { equipmentId, status, message, level, metadata } = req.body;
      
      console.log(`🔗 EAM Webhook received for equipment: ${equipmentId}`);
      console.log(`   Status: ${status}, Level: ${level}, Message: ${message}`);
      
      // Validate required fields
      if (!equipmentId || !status) {
        return res.status(400).json({ 
          message: "Missing required fields: equipmentId and status are required" 
        });
      }

      // Update equipment status
      const updatedEquipment = await storage.updateEquipmentStatus(equipmentId, status, metadata);
      
      // Create alert if status indicates an issue
      if (status === 'DOWN' || status === 'WARNING') {
        const alertData = {
          equipmentId,
          level: level || 'MINOR',
          message: message || `Equipment ${equipmentId} status changed to ${status}`,
        };
        
        const alert = await storage.createAlert(alertData);
        broadcastToClients('alert_created', alert);
        console.log(`⚠️ Alert created for EAM event: ${alert.id}`);
      }

      // Broadcast equipment update to connected clients
      broadcastToClients('equipment_updated', updatedEquipment);
      
      console.log(`✅ EAM webhook processed successfully for equipment: ${equipmentId}`);
      res.json({ 
        success: true, 
        message: "EAM event processed",
        equipment: updatedEquipment 
      });
      
    } catch (error) {
      console.error('❌ EAM webhook processing failed:', error);
      res.status(500).json({ 
        message: "Failed to process EAM event",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // EAM Dashboard Data Retrieval API
  app.get("/api/eam/status", async (req, res) => {
    try {
      const { area, type, status } = req.query;
      
      console.log(`📊 EAM Status request - Area: ${area}, Type: ${type}, Status: ${status}`);
      
      let equipment = await storage.getEquipment();
      
      // Filter by area if specified
      if (area && area !== 'all') {
        equipment = equipment.filter(eq => eq.area === area);
      }
      
      // Filter by type if specified
      if (type && type !== 'all') {
        equipment = equipment.filter(eq => eq.type === type);
      }
      
      // Filter by status if specified
      if (status && status !== 'all') {
        equipment = equipment.filter(eq => eq.status === status);
      }
      
      // Get system stats
      const stats = await storage.getSystemStats();
      
      const response = {
        timestamp: new Date().toISOString(),
        equipment: equipment,
        summary: {
          total: equipment.length,
          up: equipment.filter(eq => eq.status === 'UP').length,
          down: equipment.filter(eq => eq.status === 'DOWN').length,
          warning: equipment.filter(eq => eq.status === 'WARNING').length,
          offline: equipment.filter(eq => eq.status === 'OFFLINE').length,
        },
        systemStats: stats
      };
      
      console.log(`✅ EAM Status data sent: ${equipment.length} equipment items`);
      res.json(response);
      
    } catch (error) {
      console.error('❌ Failed to fetch EAM status:', error);
      res.status(500).json({ 
        message: "Failed to fetch EAM status",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // SITA EAM Dashboard Integration Routes
  app.get("/api/sita-eam/status", async (req, res) => {
    try {
      const { area, type } = req.query;
      
      console.log(`🔗 SITA EAM Status request - Area: ${area}, Type: ${type}`);
      
      // Fetch data from SITA EAM dashboard
      const equipment = await sitaEamService.getEquipmentStatus(
        area as string, 
        type as string
      );
      
      // Get alerts from SITA EAM
      const alerts = await sitaEamService.getAlerts(10);
      
      const response = {
        timestamp: new Date().toISOString(),
        source: 'SITA EAM Dashboard',
        dashboardUrl: 'https://prd-eam.dashboard.sita.aero/ndr/desktop',
        equipment: equipment,
        alerts: alerts,
        summary: {
          total: equipment.length,
          up: equipment.filter(eq => eq.status === 'UP').length,
          down: equipment.filter(eq => eq.status === 'DOWN').length,
          warning: equipment.filter(eq => eq.status === 'WARNING').length,
          offline: equipment.filter(eq => eq.status === 'OFFLINE').length,
        }
      };
      
      console.log(`✅ SITA EAM Status data sent: ${equipment.length} equipment items, ${alerts.length} alerts`);
      res.json(response);
      
    } catch (error) {
      console.error('❌ Failed to fetch SITA EAM status:', error);
      res.status(500).json({ 
        message: "Failed to fetch SITA EAM status",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post("/api/sita-eam/sync", async (req, res) => {
    try {
      const { area, type } = req.body;
      
      console.log(`🔄 SITA EAM Sync request - Area: ${area}, Type: ${type}`);
      
      // Fetch latest data from SITA EAM
      const sitaEquipment = await sitaEamService.getEquipmentStatus(area, type);
      const sitaAlerts = await sitaEamService.getAlerts(50);
      
      // Sync equipment data to local storage
      let syncedCount = 0;
      for (const sitaEq of sitaEquipment) {
        try {
          // Check if equipment exists locally
          const existing = await storage.getEquipmentById(sitaEq.id);
          
          if (existing) {
            // Update existing equipment
            await storage.updateEquipmentStatus(sitaEq.id, sitaEq.status, sitaEq.metadata);
            syncedCount++;
          } else {
            // Create new equipment
            await storage.createEquipment({
              name: sitaEq.name,
              type: sitaEq.type,
              area: sitaEq.area,
              location: sitaEq.location,
              status: sitaEq.status,
              uptime: sitaEq.uptime,
              metadata: sitaEq.metadata,
            });
            syncedCount++;
          }
        } catch (syncError) {
          console.error(`❌ Failed to sync equipment ${sitaEq.id}:`, syncError);
        }
      }
      
      // Sync alerts
      let alertCount = 0;
      for (const sitaAlert of sitaAlerts) {
        try {
          await storage.createAlert({
            equipmentId: sitaAlert.equipmentId,
            level: sitaAlert.level,
            message: sitaAlert.message,
          });
          alertCount++;
        } catch (syncError) {
          console.error(`❌ Failed to sync alert ${sitaAlert.id}:`, syncError);
        }
      }
      
      // Broadcast updates to connected clients
      broadcastToClients('sita_eam_sync_completed', {
        equipmentSynced: syncedCount,
        alertsSynced: alertCount,
        timestamp: new Date().toISOString()
      });
      
      console.log(`✅ SITA EAM Sync completed: ${syncedCount} equipment, ${alertCount} alerts`);
      res.json({
        success: true,
        message: "SITA EAM sync completed",
        equipmentSynced: syncedCount,
        alertsSynced: alertCount,
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('❌ SITA EAM sync failed:', error);
      res.status(500).json({ 
        message: "Failed to sync with SITA EAM",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.get("/api/sita-eam/test-connection", async (req, res) => {
    try {
      console.log('🔗 Testing SITA EAM connection...');
      
      const isConnected = await sitaEamService.testConnection();
      
      if (isConnected) {
        console.log('✅ SITA EAM connection test successful');
        res.json({
          success: true,
          message: "SITA EAM connection successful",
          dashboardUrl: 'https://prd-eam.dashboard.sita.aero/ndr/desktop',
          timestamp: new Date().toISOString()
        });
      } else {
        console.log('❌ SITA EAM connection test failed');
        res.status(503).json({
          success: false,
          message: "SITA EAM connection failed",
          dashboardUrl: 'https://prd-eam.dashboard.sita.aero/ndr/desktop',
          timestamp: new Date().toISOString()
        });
      }
      
    } catch (error) {
      console.error('❌ SITA EAM connection test error:', error);
      res.status(500).json({ 
        message: "SITA EAM connection test error",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Equipment status monitoring (real-time updates)
  setInterval(async () => {
    try {
      const equipment = await storage.getEquipment();
      if (equipment.length > 0) {
        // Simulate real-time equipment status changes
        const randomEquipment = equipment[Math.floor(Math.random() * equipment.length)];
        const possibleStatuses = ['UP', 'DOWN', 'WARNING', 'OFFLINE'];
        const currentStatus = randomEquipment.status;
        
        // Only change status occasionally (20% chance) to simulate real scenarios
        if (Math.random() < 0.2) {
          const newStatus = possibleStatuses[Math.floor(Math.random() * possibleStatuses.length)];
          
          if (newStatus !== currentStatus) {
            console.log(`🔄 Simulating status change: ${randomEquipment.name} ${currentStatus} → ${newStatus}`);
            
            // Update equipment status
            const updatedEquipment = await storage.updateEquipmentStatus(randomEquipment.id, newStatus);
            
            if (updatedEquipment) {
              // Broadcast the update to all connected clients
              broadcastToClients('equipment_updated', updatedEquipment);
              
              // Create alert for status changes
              if (newStatus === 'DOWN' || newStatus === 'WARNING') {
                const alertLevel = newStatus === 'DOWN' ? 'CRITICAL' : 'MAJOR';
                const alert = await storage.createAlert({
                  equipmentId: randomEquipment.id,
                  level: alertLevel,
                  message: `${randomEquipment.name} est ${newStatus} - ${randomEquipment.location}`,
                });
                
                // Broadcast new alert
                broadcastToClients('new_alert', alert);
                
                // Update system stats
                const stats = await storage.getSystemStats();
                if (stats) {
                  broadcastToClients('stats', stats);
                }
              }
            }
          }
        }
        
        // Update uptime values periodically
        equipment.forEach(async (eq) => {
          if (eq.status === 'UP') {
            const currentUptime = parseFloat(eq.uptime.replace('%', ''));
            const newUptime = Math.max(95, currentUptime + (Math.random() - 0.5) * 2);
            eq.uptime = `${newUptime.toFixed(1)}%`;
            eq.lastUpdate = new Date();
            
            // Broadcast equipment update
            broadcastToClients('equipment_updated', eq);
          }
        });
        
        console.log(`📊 Equipment status check: ${equipment.length} items monitored, WebSocket clients: ${connectedClients.size}`);
      }
    } catch (error) {
      console.error('❌ Equipment status monitoring failed:', error);
    }
  }, 10000); // Every 10 seconds for more frequent updates

  // Monitoring routes
  app.use('/api/monitoring', monitoringRoutes);

  // Event listeners for monitoring
  eventBus.onEvent(SystemEvents.EQUIPMENT_STATUS_CHANGED, (data) => {
    console.log('📊 Equipment status changed:', data);
  });

  eventBus.onEvent(SystemEvents.EQUIPMENT_ALERT_CREATED, (data) => {
    console.log('🚨 Equipment alert created:', data);
  });

  eventBus.onEvent(SystemEvents.SITA_DATA_SYNCED, (data) => {
    console.log('🔄 SITA data synced:', data);
  });

  return httpServer;
}
