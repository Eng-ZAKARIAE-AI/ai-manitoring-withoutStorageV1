import { useState, useEffect, useCallback } from 'react';
import { Equipment, Alert, SystemStats, WebSocketMessage } from '@/types/equipment';

export function useWebSocket() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Fix: Use the correct WebSocket URL format
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    const port = window.location.port || (window.location.protocol === "https:" ? "443" : "80");
    const wsUrl = `${protocol}//${host}:${port}/ws`;
    
    console.log('🔌 Connecting to WebSocket:', wsUrl);
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setIsConnected(true);
      console.log('✅ WebSocket connected successfully');
    };

    socket.onclose = () => {
      setIsConnected(false);
      console.log('❌ WebSocket disconnected');
    };

    socket.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        console.log('📨 WebSocket message received:', message.event, message.data);
        handleWebSocketMessage(message);
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error);
      }
    };

    socket.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };

    return () => {
      console.log('🔌 Closing WebSocket connection');
      socket.close();
    };
  }, []);

  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    console.log('🔄 Processing WebSocket message:', message.event);
    
    switch (message.event) {
      case 'equipment':
        console.log('📋 Setting equipment data:', message.data);
        setEquipment(Array.isArray(message.data) ? message.data : []);
        break;
      case 'equipment_updated':
        console.log('🔄 Updating equipment:', message.data);
        setEquipment(prev => 
          prev.map(eq => eq.id === message.data.id ? message.data : eq)
        );
        break;
      case 'equipment_created':
        console.log('➕ Adding new equipment:', message.data);
        setEquipment(prev => [...prev, message.data]);
        break;
      case 'alerts':
        console.log('🚨 Setting alerts data:', message.data);
        setAlerts(message.data);
        break;
      case 'new_alert':
        console.log('🚨 Adding new alert:', message.data);
        setAlerts(prev => [message.data, ...prev]);
        break;
      case 'alert_resolved':
        console.log('✅ Resolving alert:', message.data);
        setAlerts(prev => 
          prev.map(alert => alert.id === message.data.id ? message.data : alert)
        );
        break;
      case 'stats':
        console.log('📊 Setting stats data:', message.data);
        setStats(message.data);
        break;
      default:
        console.log('❓ Unknown WebSocket event:', message.event);
    }
  }, []);

  return {
    equipment,
    alerts,
    stats,
    isConnected,
  };
}
