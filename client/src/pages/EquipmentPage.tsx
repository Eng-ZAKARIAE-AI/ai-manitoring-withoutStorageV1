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
import { Equipment } from "@/types/equipment";

export default function EquipmentPage() {
  const [activeSection, setActiveSection] = useState('equipment');
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: equipment = [], isLoading, error } = useQuery({
    queryKey: ['/api/equipment'],
    queryFn: () => apiClient.getEquipment(),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: 1000,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['/api/alerts/recent'],
    queryFn: () => apiClient.getRecentAlerts(10),
    refetchInterval: 30000,
    retry: 3,
    retryDelay: 1000,
  });

  const filteredEquipment = equipment.filter(eq => {
    const matchesSearch = eq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         eq.area.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesArea = areaFilter === 'ALL' || eq.area === areaFilter;
    const matchesType = typeFilter === 'ALL' || eq.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || eq.status === statusFilter;
    
    return matchesSearch && matchesArea && matchesType && matchesStatus;
  });

  const stats = {
    total: equipment.length,
    up: equipment.filter(eq => eq.status === 'UP').length,
    down: equipment.filter(eq => eq.status === 'DOWN').length,
    warning: equipment.filter(eq => eq.status === 'WARNING').length,
    availability: equipment.length > 0 
      ? Math.round((equipment.filter(eq => eq.status === 'UP').length / equipment.length) * 100)
      : 0
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UP': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'DOWN': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'WARNING': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'UP': return 'fas fa-check-circle text-green-400';
      case 'DOWN': return 'fas fa-times-circle text-red-400';
      case 'WARNING': return 'fas fa-exclamation-triangle text-yellow-400';
      default: return 'fas fa-question-circle text-gray-400';
    }
  };

  const getAreaIcon = (area: string) => {
    switch (area) {
      case 'CHECK_IN': return 'fas fa-desktop text-blue-400';
      case 'BOARDING': return 'fas fa-plane-departure text-green-400';
      case 'BACKOFFICE': return 'fas fa-building text-purple-400';
      default: return 'fas fa-cog text-gray-400';
    }
  };

  const handleStatusUpdate = async (equipmentId: string, newStatus: string) => {
    try {
      await apiClient.updateEquipmentStatus(equipmentId, newStatus);
      // Refetch equipment to update the list
      window.location.reload();
    } catch (error) {
      console.error('Failed to update equipment status:', error);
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
            <p className="text-gray-400">Chargement des équipements...</p>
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
            <p className="text-gray-400">Impossible de charger les équipements</p>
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
          equipment={equipment}
          unreadAlerts={alerts.filter(a => !a.resolved).length}
          onNotificationsClick={() => setShowNotifications(true)}
        />
        
        <main className="flex-1 overflow-y-auto p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Gestion des Équipements</h1>
            <p className="text-gray-400">Surveillance et gestion de tous les équipements aéroportuaires</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Total Équipements</p>
                    <p className="text-2xl font-bold text-white">{stats.total}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-server text-blue-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Disponibilité</p>
                    <p className="text-2xl font-bold text-green-400">{stats.availability}%</p>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-chart-line text-green-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-dark-surface border-gray-700">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">En Panne</p>
                    <p className="text-2xl font-bold text-red-400">{stats.down}</p>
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
                    <p className="text-sm text-gray-400">Avertissements</p>
                    <p className="text-2xl font-bold text-yellow-400">{stats.warning}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-exclamation-circle text-yellow-400 text-xl"></i>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="bg-dark-surface border-gray-700 mb-6">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Rechercher</label>
                  <Input
                    placeholder="Rechercher un équipement..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-dark-surface-2 border-gray-600 text-white"
                  />
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Zone</label>
                  <Select value={areaFilter} onValueChange={setAreaFilter}>
                    <SelectTrigger className="bg-dark-surface-2 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dark-surface-2 border-gray-600">
                      <SelectItem value="ALL">Toutes les zones</SelectItem>
                      <SelectItem value="CHECK_IN">Check-in</SelectItem>
                      <SelectItem value="BOARDING">Embarquement</SelectItem>
                      <SelectItem value="BACKOFFICE">Backoffice</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Type</label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="bg-dark-surface-2 border-gray-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dark-surface-2 border-gray-600">
                      <SelectItem value="ALL">Tous les types</SelectItem>
                      <SelectItem value="CHECK_IN_KIOSK">Kiosque Check-in</SelectItem>
                      <SelectItem value="BOARDING_GATE">Porte d'embarquement</SelectItem>
                      <SelectItem value="BAGGAGE_SYSTEM">Système bagages</SelectItem>
                      <SelectItem value="SECURITY_SCANNER">Scanner sécurité</SelectItem>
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
                      <SelectItem value="UP">Opérationnel</SelectItem>
                      <SelectItem value="DOWN">En panne</SelectItem>
                      <SelectItem value="WARNING">Avertissement</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Equipment List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEquipment.length === 0 ? (
              <div className="col-span-full">
                <Card className="bg-dark-surface border-gray-700">
                  <CardContent className="p-8 text-center">
                    <i className="fas fa-server text-gray-400 text-4xl mb-4"></i>
                    <h3 className="text-lg font-semibold text-white mb-2">Aucun équipement trouvé</h3>
                    <p className="text-gray-400">Aucun équipement ne correspond à vos critères de recherche.</p>
                  </CardContent>
                </Card>
              </div>
            ) : (
              filteredEquipment.map((eq) => (
                <Card key={eq.id} className="bg-dark-surface border-gray-700 hover:border-gray-600 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <i className={`${getAreaIcon(eq.area)} text-xl`}></i>
                        <Badge className={getStatusColor(eq.status)}>
                          {eq.status}
                        </Badge>
                      </div>
                      <i className={`${getStatusIcon(eq.status)} text-xl`}></i>
                    </div>

                    <h3 className="text-white font-medium mb-2">{eq.name}</h3>
                    
                    <div className="space-y-2 text-sm text-gray-400 mb-4">
                      <p>Zone: <span className="text-white">{eq.area}</span></p>
                      <p>Type: <span className="text-white">{eq.type}</span></p>
                      <p>Uptime: <span className="text-white">{eq.uptime}%</span></p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-xs text-gray-400">
                        ID: {eq.id}
                      </div>
                      {eq.status !== 'UP' && (
                        <Button
                          onClick={() => handleStatusUpdate(eq.id, 'UP')}
                          size="sm"
                          variant="outline"
                          className="text-xs"
                        >
                          <i className="fas fa-check mr-1"></i>
                          Réparer
                        </Button>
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
