import { Alert } from "@/types/equipment";

interface RecentAlertsProps {
  alerts: Alert[];
  onViewAll: () => void;
}

export function RecentAlerts({ alerts, onViewAll }: RecentAlertsProps) {
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'border-red-500/20 bg-red-900/10';
      case 'MAJOR': return 'border-yellow-500/20 bg-yellow-900/10';
      case 'MINOR': return 'border-blue-500/20 bg-blue-900/10';
      case 'RESOLVED': return 'border-green-500/20 bg-green-900/10';
      default: return 'border-gray-500/20 bg-gray-900/10';
    }
  };

  const getLevelTextColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'text-red-400';
      case 'MAJOR': return 'text-yellow-400';
      case 'MINOR': return 'text-blue-400';
      case 'RESOLVED': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const getDotColor = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'bg-red-400';
      case 'MAJOR': return 'bg-yellow-400';
      case 'MINOR': return 'bg-blue-400';
      case 'RESOLVED': return 'bg-green-400';
      default: return 'bg-gray-400';
    }
  };

  const formatTime = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="recent-alerts-panel">
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Alertes Récentes</h3>
          <button 
            className="text-primary-blue text-sm font-medium hover:text-blue-300 transition-colors"
            onClick={onViewAll}
            data-testid="button-view-all-alerts"
          >
            Voir tout
          </button>
        </div>
      </div>
      
      <div className="p-4 space-y-4">
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <i className="fas fa-check-circle text-green-400 text-3xl mb-2"></i>
            <p className="text-gray-400">Aucune alerte récente</p>
          </div>
        ) : (
          alerts.slice(0, 3).map((alert) => (
            <div 
              key={alert.id} 
              className={`flex items-start space-x-3 p-3 border rounded-lg ${getLevelColor(alert.level)}`}
              data-testid={`alert-item-${alert.id}`}
            >
              <div className={`w-2 h-2 ${getDotColor(alert.level)} rounded-full mt-2 flex-shrink-0`}></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-medium ${getLevelTextColor(alert.level)}`} data-testid={`alert-level-${alert.id}`}>
                    {alert.level}
                  </p>
                  <span className="text-gray-400 text-xs" data-testid={`alert-time-${alert.id}`}>
                    {formatTime(alert.timestamp)}
                  </span>
                </div>
                <p className="text-white text-sm mt-1" data-testid={`alert-message-${alert.id}`}>
                  {alert.message}
                </p>
                <div className="text-gray-400 text-xs mt-1">
                  {alert.whatsappSent ? (
                    <span>
                      <i className="fab fa-whatsapp mr-1"></i>
                      Alerte WhatsApp envoyée à l'équipe technique
                    </span>
                  ) : alert.aiAnalysis ? (
                    <span>
                      <i className="fas fa-robot mr-1"></i>
                      IA: {alert.aiAnalysis}
                    </span>
                  ) : (
                    <span>
                      <i className="fas fa-check mr-1"></i>
                      {alert.level === 'RESOLVED' ? 'Résolution automatique - Pas d\'intervention manuelle requise' : 'En cours de traitement'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
