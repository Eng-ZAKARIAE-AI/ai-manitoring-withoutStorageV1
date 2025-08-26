import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { aiService } from "./services/aiService";
import { whatsappService } from "./services/whatsappService";
import { insertEquipmentSchema, insertAlertSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  const connectedClients = new Set<WebSocket>();

  wss.on('connection', async (ws) => {
    connectedClients.add(ws);
    console.log('WebSocket client connected');

    ws.on('close', () => {
      connectedClients.delete(ws);
      console.log('WebSocket client disconnected');
    });

    // Send initial data (fixed: await now valid)
    sendToClient(ws, 'equipment', await storage.getEquipment());
    sendToClient(ws, 'alerts', await storage.getRecentAlerts(5));
    sendToClient(ws, 'stats', await storage.getSystemStats());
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
      const resolvedData = await Promise.resolve(data);
      client.send(JSON.stringify({ event, data: resolvedData }));
    }
  }

  // Equipment routes
  app.get("/api/equipment", async (req, res) => {
    try {
      const equipment = await storage.getEquipment();
      res.json(equipment);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch equipment" });
    }
  });

  app.get("/api/equipment/:area", async (req, res) => {
    try {
      const { area } = req.params;
      const equipment = await storage.getEquipmentByArea(area);
      res.json(equipment);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch equipment by area" });
    }
  });

  app.post("/api/equipment", async (req, res) => {
    try {
      const validatedData = insertEquipmentSchema.parse(req.body);
      const equipment = await storage.createEquipment(validatedData);

      broadcastToClients('equipment_created', equipment);
      res.status(201).json(equipment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid equipment data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create equipment" });
      }
    }
  });

  app.put("/api/equipment/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const equipment = await storage.updateEquipmentStatus(id, status);
      if (!equipment) {
        return res.status(404).json({ message: "Equipment not found" });
      }

      // Create alert for status changes
      if (status === 'DOWN' || status === 'OFFLINE') {
        const alertLevel = equipment.type === 'BGR' || equipment.area === 'BOARDING' ? 'CRITICAL' : 'MAJOR';
        const alert = await storage.createAlert({
          equipmentId: id,
          level: alertLevel,
          message: `${equipment.name} est ${status} - ${equipment.location}`,
        });

        // AI analysis
        const aiAnalysis = await aiService.analyzeIncident(equipment.name, status);
        alert.aiAnalysis = aiAnalysis.recommendation;

        // Send WhatsApp alert for critical incidents
        if (alertLevel === 'CRITICAL') {
          await whatsappService.sendCriticalAlert(equipment.name, alert.message);
          alert.whatsappSent = 1;
        }

        broadcastToClients('new_alert', alert);
      }

      broadcastToClients('equipment_updated', equipment);
      res.json(equipment);
    } catch (error) {
      res.status(500).json({ message: "Failed to update equipment status" });
    }
  });

  // Alert routes
  app.get("/api/alerts", async (req, res) => {
    try {
      const alerts = await storage.getAlerts();
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.get("/api/alerts/recent", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const alerts = await storage.getRecentAlerts(limit);
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recent alerts" });
    }
  });

  app.get("/api/alerts/critical", async (req, res) => {
    try {
      const alerts = await storage.getCriticalAlerts();
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch critical alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const validatedData = insertAlertSchema.parse(req.body);
      const alert = await storage.createAlert(validatedData);

      broadcastToClients('new_alert', alert);
      res.status(201).json(alert);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid alert data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create alert" });
      }
    }
  });

  app.put("/api/alerts/:id/resolve", async (req, res) => {
    try {
      const { id } = req.params;
      const alert = await storage.resolveAlert(id);

      if (!alert) {
        return res.status(404).json({ message: "Alert not found" });
      }

      broadcastToClients('alert_resolved', alert);
      res.json(alert);
    } catch (error) {
      res.status(500).json({ message: "Failed to resolve alert" });
    }
  });

  // AI Analysis routes
  app.post("/api/ai/analyze", async (req, res) => {
    try {
      const { equipmentName, status, logs } = req.body;
      const analysis = await aiService.analyzeIncident(equipmentName, status, logs);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: "Failed to perform AI analysis" });
    }
  });

  app.get("/api/ai/predictions", async (req, res) => {
    try {
      const analysis = await aiService.getPredictiveAnalysis();
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ message: "Failed to get AI predictions" });
    }
  });

  // System stats routes
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getSystemStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch system stats" });
    }
  });

  // WhatsApp routes
  app.post("/api/whatsapp/test", async (req, res) => {
    try {
      const success = await whatsappService.testConnection();
      res.json({ success, message: success ? "Test successful" : "Test failed" });
    } catch (error) {
      res.status(500).json({ message: "Failed to test WhatsApp connection" });
    }
  });

  app.post("/api/whatsapp/alert", async (req, res) => {
    try {
      const { equipmentName, message, alertLevel } = req.body;
      const success = await whatsappService.sendAlert({
        to: '',
        message,
        equipmentName,
        alertLevel,
      });
      res.json({ success });
    } catch (error) {
      res.status(500).json({ message: "Failed to send WhatsApp alert" });
    }
  });

  // Simulate equipment status changes for demo - More dynamic
  setInterval(async () => {
    const equipment = await storage.getEquipment();
    if (equipment.length > 0) {
      const randomEquipment = equipment[Math.floor(Math.random() * equipment.length)];
      if (Math.random() < 0.3) { // 30% chance - more frequent changes
        const newStatus = randomEquipment.status === 'UP' ? 
          (Math.random() < 0.6 ? 'WARNING' : 'DOWN') : 'UP';

        await storage.updateEquipmentStatus(randomEquipment.id, newStatus);
        broadcastToClients('equipment_updated', { ...randomEquipment, status: newStatus });
        
        // Update stats dynamically
        const stats = await storage.getSystemStats();
        if (stats) {
          stats.resolvedIncidents += Math.floor(Math.random() * 2);
          stats.whatsappAlerts += Math.floor(Math.random() * 1);
          await storage.updateSystemStats(stats);
          broadcastToClients('stats_updated', stats);
        }
      }
    }
  }, 10000); // Every 10 seconds - more frequent updates

  // Manual trigger endpoints for testing
  app.post("/api/simulate/equipment-failure", async (req, res) => {
    try {
      const equipment = await storage.getEquipment();
      const randomEquipment = equipment[Math.floor(Math.random() * equipment.length)];
      const newStatus = 'DOWN';
      
      await storage.updateEquipmentStatus(randomEquipment.id, newStatus);
      broadcastToClients('equipment_updated', { ...randomEquipment, status: newStatus });
      
      res.json({ 
        message: `Simulated failure for ${randomEquipment.name}`,
        equipment: { ...randomEquipment, status: newStatus }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to simulate equipment failure" });
    }
  });

  app.post("/api/simulate/equipment-recovery", async (req, res) => {
    try {
      const equipment = await storage.getEquipment();
      const downEquipment = equipment.filter(eq => eq.status === 'DOWN' || eq.status === 'WARNING');
      
      if (downEquipment.length > 0) {
        const randomEquipment = downEquipment[Math.floor(Math.random() * downEquipment.length)];
        const newStatus = 'UP';
        
        await storage.updateEquipmentStatus(randomEquipment.id, newStatus);
        broadcastToClients('equipment_updated', { ...randomEquipment, status: newStatus });
        
        res.json({ 
          message: `Simulated recovery for ${randomEquipment.name}`,
          equipment: { ...randomEquipment, status: newStatus }
        });
      } else {
        res.json({ message: "No equipment currently down to recover" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to simulate equipment recovery" });
    }
  });

  app.post("/api/simulate/critical-alert", async (req, res) => {
    try {
      const equipment = await storage.getEquipment();
      const randomEquipment = equipment[Math.floor(Math.random() * equipment.length)];
      
      const alert = await storage.createAlert({
        equipmentId: randomEquipment.id,
        level: 'CRITICAL',
        message: `Simulated critical alert for ${randomEquipment.name} - Immediate attention required`,
      });

      broadcastToClients('new_alert', alert);
      res.json({ 
        message: `Simulated critical alert for ${randomEquipment.name}`,
        alert
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to simulate critical alert" });
    }
  });

  return httpServer;
}
