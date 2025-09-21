import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { StatsCard } from "@/components/StatsCard";
import { EquipmentAreaCard } from "@/components/EquipmentAreaCard";
import { RecentAlerts } from "@/components/RecentAlerts";
import { AIAnalysisPanel } from "@/components/AIAnalysisPanel";
import { RealTimeEquipmentVisualization } from "@/components/RealTimeEquipmentVisualization";
import { EquipmentMapVisualization } from "@/components/EquipmentMapVisualization";
import { LiveStatusIndicator } from "@/components/LiveStatusIndicator";
import { SystemMonitoringPanel } from "@/components/SystemMonitoringPanel";
import { useWebSocket } from "@/hooks/useWebSocket";
import { apiClient } from "@/lib/api";
import { SystemStats } from "@/types/equipment";

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState('overview');
  const [showNotifications, setShowNotifications] = useState(false);
  const [, setLocation] = useLocation();

  // WebSocket hook for real-time data
  const { equipment, alerts, stats: wsStats, isConnected } = useWebSocket();

  // Fallback API call only if WebSocket is not connected
  const { data: apiStats, error: apiError } = useQuery<SystemStats>({
    queryKey: ['/api/stats'],
    queryFn: () => apiClient.getStats(),
    refetchInterval: isConnected ? false : 30000, // Only refetch if WebSocket is down
    enabled: !isConnected, // Only run if WebSocket is not connected
    retry: 3,
    retryDelay: 1000,
  });

  // Fallback equipment data
  const { data: apiEquipment } = useQuery({
    queryKey: ['/api/equipment'],
    queryFn: () => apiClient.getEquipment(),
    refetchInterval: isConnected ? false : 30000,
    enabled: !isConnected && equipment.length === 0,
    retry: 3,
    retryDelay: 1000,
  });

  // Fallback alerts data
  const { data: apiAlerts } = useQuery({
    queryKey: ['/api/alerts/recent'],
    queryFn: () => apiClient.getRecentAlerts(10),
    refetchInterval: isConnected ? false : 30000,
    enabled: !isConnected && alerts.length === 0,
    retry: 3,
    retryDelay: 1000,
  });

  // Prioritize WebSocket data over API data
  const stats = wsStats || apiStats;
  const currentEquipment = equipment.length > 0 ? equipment : (apiEquipment || []);
  const currentAlerts = alerts.length > 0 ? alerts : (apiAlerts || []);

  const formatLastUpdate = () => {
    return new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getEquipmentByArea = (area: string) => {
    return currentEquipment.filter(eq => eq.area === area);
  };

  const criticalAlerts = currentAlerts.filter(alert =>
    alert.level === 'CRITICAL' && !alert.resolved
  );

  const systemStatus = isConnected ? "Système opérationnel" : "Connexion en cours...";

  // Navigation handlers
  const handleViewAllAlerts = () => {
    setLocation('/alerts');
  };

  const handleViewEquipmentArea = (area: string) => {
    // For now, just log the area. You can implement area-specific views later
    console.log(`Viewing equipment for area: ${area}`);
  };

  // Debug logging
  console.log('🔍 Dashboard render:', {
    wsConnected: isConnected,
    equipmentCount: currentEquipment.length,
    alertsCount: currentAlerts.length,
    statsAvailable: !!stats,
    apiError: apiError?.message
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        systemStatus={systemStatus}
        lastUpdate={formatLastUpdate()}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          equipment={currentEquipment}
          unreadAlerts={currentAlerts.filter(a => !a.resolved).length}
          onNotificationsClick={() => setShowNotifications(true)}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {/* Connection Status Banner */}
          {!isConnected && (
            <div className="mb-6 bg-yellow-900/20 border border-yellow-500 rounded-lg p-4">
              <div className="flex items-center">
                <i className="fas fa-exclamation-triangle text-yellow-400 text-lg mr-3"></i>
                <div>
                  <h3 className="text-yellow-400 font-semibold">Mode Hors Ligne</h3>
                  <p className="text-yellow-300 text-sm">
                    Connexion WebSocket perdue. Utilisation des données API en cache.
                    {apiError && <span className="block text-red-300">Erreur API: {apiError.message}</span>}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Critical Alerts Banner */}
          {criticalAlerts.length > 0 && (
            <div className="mb-6 bg-red-900/20 border border-red-500 rounded-lg p-4" data-testid="critical-alerts-banner">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <i className="fas fa-exclamation-triangle text-red-400 text-lg mr-3"></i>
                  <div>
                    <h3 className="text-red-400 font-semibold">Alertes Critiques Actives</h3>
                    <p className="text-red-300 text-sm">
                      {criticalAlerts.length} équipement{criticalAlerts.length !== 1 ? 's' : ''} en état critique nécessitent une intervention immédiate
                    </p>
                  </div>
                </div>
                <button
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-medium transition-colors"
                  data-testid="button-view-critical-alerts"
                  onClick={handleViewAllAlerts}
                >
                  Voir détails
                </button>
              </div>
            </div>
          )}

          {/* Overview Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatsCard
              title="Disponibilité Globale"
              value={stats?.globalAvailability || "0%"}
              subtitle=""
              icon="fas fa-chart-line"
              iconColor="bg-green-500/10 text-green-400"
              trend={{
                value: "+2.1% vs hier",
                isPositive: true,
                icon: "fas fa-arrow-up"
              }}
            />

            <StatsCard
              title="Incidents Résolus"
              value={stats?.resolvedIncidents || 0}
              subtitle="Dernières 24h"
              icon="fas fa-tools"
              iconColor="bg-blue-500/10 text-blue-400"
            />

            <StatsCard
              title="Temps Moyen Résolution"
              value={stats?.avgResolutionTime || "0m"}
              subtitle="Objectif: 15m"
              icon="fas fa-stopwatch"
              iconColor="bg-yellow-500/10 text-yellow-400"
            />

            <StatsCard
              title="Alertes WhatsApp"
              value={stats?.whatsappAlerts || 0}
              subtitle="Envoyées aujourd'hui"
              icon="fab fa-whatsapp"
              iconColor="bg-green-500/10 text-green-400"
            />
          </div>

          {/* Real-Time Equipment Visualization */}
          <div className="mb-8">
            <RealTimeEquipmentVisualization equipment={currentEquipment} />
          </div>

          {/* Equipment Map Visualization */}
          <div className="mb-8">
            <EquipmentMapVisualization equipment={currentEquipment} />
          </div>

          {/* Live Status Overview */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold">Live Status Overview</h2>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'} animate-pulse`}></div>
                <span className="text-sm text-gray-600">
                  {isConnected ? 'Real-time updates' : 'Offline mode'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {currentEquipment.slice(0, 8).map((eq) => (
                <LiveStatusIndicator
                  key={eq.id}
                  equipment={eq}
                  showDetails={false}
                />
              ))}
            </div>
          </div>

          {/* Equipment Status by Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <EquipmentAreaCard
              title="Check-in"
              icon="fas fa-desktop text-blue-400"
              iconColor="bg-blue-500/10"
              equipment={getEquipmentByArea('CHECK_IN')}
              onViewDetails={() => handleViewEquipmentArea('CHECK_IN')}
            />

            <EquipmentAreaCard
              title="Embarquement"
              icon="fas fa-plane-departure text-green-400"
              iconColor="bg-green-500/10"
              equipment={getEquipmentByArea('BOARDING')}
              onViewDetails={() => handleViewEquipmentArea('BOARDING')}
            />

            <EquipmentAreaCard
              title="Backoffice"
              icon="fas fa-building text-purple-400"
              iconColor="bg-purple-500/10"
              equipment={getEquipmentByArea('BACKOFFICE')}
              onViewDetails={() => handleViewEquipmentArea('BACKOFFICE')}
            />
          </div>

          {/* Recent Alerts and AI Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <RecentAlerts
              alerts={currentAlerts}
              onViewAll={handleViewAllAlerts}
            />

            <AIAnalysisPanel />
          </div>

          {/* System Monitoring Panel */}
          <div className="mb-8">
            <SystemMonitoringPanel />
          </div>

          {/* About Section */}
          <div className="bg-dark-surface-2 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <i className="fas fa-user-circle text-primary-blue text-2xl mr-3"></i>
              <h3 className="text-lg font-semibold text-white">À propos du Développeur</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-primary-blue font-medium mb-2">ZAKARIAE EL HADDOUCHI</h4>
                <p className="text-gray-300 text-sm mb-3">
                  Ingénieur en Intelligence Artificielle & et Développeur Full-Stack
                  passionné par l'IA et la surveillance en temps réel.
                  Créateur d'AeroGuard, un système innovant de surveillance intelligente des équipements aéroportuaires.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-gray-400">
                    <i className="fas fa-envelope w-4 mr-2"></i>
                    <a href="mailto:zakaria.elhaddouchi2004@gmail.com" className="text-primary-blue hover:underline">
                      zakaria.elhaddouchi2004@gmail.com
                    </a>
                  </div>
                  <div className="flex items-center text-gray-400">
                    <i className="fab fa-linkedin w-4 mr-2"></i>
                    <a href="https://www.linkedin.com/in/zakariae-el-haddouchi-992474339/"
                       target="_blank"
                       rel="noopener noreferrer"
                       className="text-primary-blue hover:underline">
                      ZAKARIAE EL HADDOUCHI sur LinkedIn
                    </a>
                  </div>
                  <div className="flex items-center text-gray-400">
                    <i className="fab fa-github w-4 mr-2"></i>
                    <a href="https://github.com/Eng-ZAKARIAE-AI/airport-ai-monitoring"
                       target="_blank"
                       rel="noopener noreferrer"
                       className="text-primary-blue hover:underline">
                      @Eng-ZAKARIAE-AI sur GitHub
                    </a>
                  </div>
                </div>
              </div>
              <div className="bg-dark-surface rounded-lg p-4">
                <h5 className="text-white font-medium mb-3">Technologies Utilisées</h5>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center text-gray-300">
                    <i className="fab fa-react text-blue-400 w-4 mr-2"></i>
                    React + TypeScript
                  </div>
                  <div className="flex items-center text-gray-300">
                    <i className="fab fa-node-js text-green-400 w-4 mr-2"></i>
                    Node.js + Express
                  </div>
                  <div className="flex items-center text-gray-300">
                    <i className="fas fa-brain text-purple-400 w-4 mr-2"></i>
                    IA Hugging Face
                  </div>
                  <div className="flex items-center text-gray-300">
                    <i className="fab fa-whatsapp text-green-400 w-4 mr-2"></i>
                    WhatsApp Twilio
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Notification Modal */}
      {showNotifications && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" data-testid="notification-modal">
          <div className="bg-dark-surface rounded-xl border border-gray-700 w-full max-w-md mx-4">
            <div className="p-6 border-b border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Notifications</h3>
                <button
                  className="text-gray-400 hover:text-white"
                  onClick={() => setShowNotifications(false)}
                  data-testid="button-close-notifications"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>
            
            <div className="p-4 max-h-96 overflow-y-auto">
              <div className="space-y-3">
                {currentAlerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="p-3 bg-dark-surface-2 rounded-lg" data-testid={`notification-${alert.id}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm font-medium ${
                        alert.level === 'CRITICAL' ? 'text-red-400' :
                        alert.level === 'MAJOR' ? 'text-yellow-400' :
                        alert.level === 'RESOLVED' ? 'text-green-400' : 'text-blue-400'
                      }`}>
                        {alert.level}
                      </span>
                      <span className="text-gray-400 text-xs">
                        {new Date(alert.timestamp).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-white text-sm">{alert.message}</p>
                    {alert.whatsappSent && (
                      <div className="flex items-center mt-2 text-xs text-green-400">
                        <i className="fab fa-whatsapp mr-1"></i>
                        Envoyé via WhatsApp
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
