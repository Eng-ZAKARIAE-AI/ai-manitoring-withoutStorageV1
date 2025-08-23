import { useState, useEffect, useCallback } from 'react';
import { Equipment, Alert, SystemStats, WebSocketMessage } from '@/types/equipment';

export function useWebSocket() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket connected');
    };

    socket.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };

    socket.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        handleWebSocketMessage(message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      socket.close();
    };
  }, []);

  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.event) {
      case 'equipment':
        setEquipment(Array.isArray(message.data) ? message.data : []);
        break;
      case 'equipment_updated':
        setEquipment(prev => 
          prev.map(eq => eq.id === message.data.id ? message.data : eq)
        );
        break;
      case 'equipment_created':
        setEquipment(prev => [...prev, message.data]);
        break;
      case 'alerts':
        setAlerts(message.data);
        break;
      case 'new_alert':
        setAlerts(prev => [message.data, ...prev]);
        break;
      case 'alert_resolved':
        setAlerts(prev => 
          prev.map(alert => alert.id === message.data.id ? message.data : alert)
        );
        break;
      case 'stats':
        setStats(message.data);
        break;
      default:
        console.log('Unknown WebSocket event:', message.event);
    }
  }, []);

  return {
    equipment,
    alerts,
    stats,
    isConnected,
  };
}
