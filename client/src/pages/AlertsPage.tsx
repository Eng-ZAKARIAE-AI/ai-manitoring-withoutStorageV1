import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiClient } from "@/lib/api";
import { Alert } from "@/types/equipment";

export default function AlertsPage() {
  const [activeSection, setActiveSection] = useState('alerts');
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: alerts = [], isLoading, error } = useQuery({
    queryKey: ['/api/alerts'],
    queryFn: () => apiClient.getAlerts(),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: 1000,
  });

  // Calculate stats from alerts data
  const stats = {
    total: alerts.length,
    active: alerts.filter(alert => !alert.resolved).length,
    resolved: alerts.filter(alert => alert.resolved).length,
    critical: alerts.filter(alert => alert.level === 'CRITICAL').length,
  };

  const filteredAlerts = alerts.filter(alert => {
    const matchesSearch = alert.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         alert.equipmentName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = levelFilter === 'ALL' || alert.level === levelFilter;
    const matchesStatus = statusFilter === 'ALL' || 
                         (statusFilter === 'ACTIVE' && !alert.resolved) ||
                         (statusFilter === 'RESOLVED' && alert.resolved);
    
    return matchesSearch && matchesLevel && matchesStatus;
  });

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'MAJOR': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'MINOR': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'RESOLVED': return 'bg-green-500/10 text-green-400 border-green-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'fas fa-exclamation-triangle text-red-400';
      case 'MAJOR': return 'fas fa-exclamation-circle text-yellow-400';
      case 'MINOR': return 'fas fa-info-circle text-blue-400';
      case 'RESOLVED': return 'fas fa-check-circle text-green-400';
      default: return 'fas fa-bell text-gray-400';
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    try {
      await apiClient.resolveAlert(alertId);
      // Refetch alerts to update the list
      window.location.reload();
    } catch (error) {
      console.error('Failed to resolve alert:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          systemStatus="Chargement..."
          lastUpdate=""
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-blue mx-auto mb-4"></div>
            <p className="text-gray-400">Chargement des alertes...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          systemStatus="Erreur"
          lastUpdate=""
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <i className="fas fa-exclamation-triangle text-red-400 text-4xl mb-4"></i>
            <h2 className="text-xl font-semibold text-white mb-2">Erreur de chargement</h2>
            <p className="text-gray-400">Impossible de charger les alertes</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        systemStatus="Système opérationnel"
        lastUpdate={new Date().toLocaleTimeString('fr-FR')}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          equipment={[]}
          unreadAlerts={stats.active}
          onNotificationsClick={() => setShowNotifications(true)}
        />
        
        <main className="flex-1 overflow-y-auto p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Gestion des Alertes</h1>
            <p className="text-gray-400">Surveillance et gestion de toutes les alertes système</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Total Alertes</p>
                    <p className="text-2xl font-bold text-white">{stats.total}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-bell text-blue-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Alertes Actives</p>
                    <p className="text-2xl font-bold text-yellow-400">{stats.active}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-exclamation-circle text-yellow-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Critiques</p>
                    <p className="text-2xl font-bold text-red-400">{stats.critical}</p>
                  </div>
                  <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-exclamation-triangle text-red-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Résolues</p>
                    <p className="text-2xl font-bold text-green-400">{stats.resolved}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-check-circle text-green-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="bg-dark-surface border-gray-700 mb-6">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Rechercher</label>
                  <Input
                    placeholder="Rechercher dans les alertes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-dark-surface-2 border-gray-600 text-white"
                  />
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Niveau</label>
                  <Select value={levelFilter} onValueChange={setLevelFilter}>
                    <SelectTrigger className="bg-dark-surface-2 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dark-surface-2 border-gray-600">
                      <SelectItem value="ALL">Tous les niveaux</SelectItem>
                      <SelectItem value="CRITICAL">Critique</SelectItem>
                      <SelectItem value="MAJOR">Majeur</SelectItem>
                      <SelectItem value="MINOR">Mineur</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Statut</label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="bg-dark-surface-2 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dark-surface-2 border-gray-600">
                      <SelectItem value="ALL">Tous les statuts</SelectItem>
                      <SelectItem value="ACTIVE">Actives</SelectItem>
                      <SelectItem value="RESOLVED">Résolues</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Alerts List */}
          <div className="space-y-4">
            {filteredAlerts.length === 0 ? (
              <Card className="bg-dark-surface border-gray-700">
                <CardContent className="p-8 text-center">
                  <i className="fas fa-bell-slash text-gray-400 text-4xl mb-4"></i>
                  <h3 className="text-lg font-semibold text-white mb-2">Aucune alerte trouvée</h3>
                  <p className="text-gray-400">Aucune alerte ne correspond à vos critères de recherche.</p>
                </CardContent>
              </Card>
            ) : (
              filteredAlerts.map((alert) => (
                <Card key={alert.id} className="bg-dark-surface border-gray-700 hover:border-gray-600 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <i className={`${getLevelIcon(alert.level)} text-xl`}></i>
                        <Badge className={getLevelColor(alert.level)}>
                          {alert.level}
                        </Badge>
                        {!alert.resolved && (
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-400 text-sm">
                          {formatTime(alert.timestamp)}
                        </span>
                        {!alert.resolved && (
                          <Button
                            onClick={() => handleResolveAlert(alert.id)}
                            size="sm"
                            variant="outline"
                            className="text-xs"
                          >
                            <i className="fas fa-check mr-1"></i>
                            Résoudre
                          </Button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-white font-medium mb-2">{alert.message}</h3>
                    
                    {alert.equipmentName && (
                      <p className="text-gray-400 text-sm mb-3">
                        Équipement: <span className="text-white">{alert.equipmentName}</span>
                      </p>
                    )}

                    {alert.aiAnalysis && (
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-3">
                        <div className="flex items-start space-x-2">
                          <i className="fas fa-robot text-blue-400 mt-1 flex-shrink-0"></i>
                          <div>
                            <p className="text-sm text-blue-400 font-medium mb-1">Analyse IA</p>
                            <p className="text-sm text-gray-300">{alert.aiAnalysis}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>ID: {alert.id}</span>
                      {alert.whatsappSent === 1 && (
                        <span className="text-green-400">
                          <i className="fab fa-whatsapp mr-1"></i>
                          WhatsApp envoyé
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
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
                {alerts.slice(0, 5).map((alert) => (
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
