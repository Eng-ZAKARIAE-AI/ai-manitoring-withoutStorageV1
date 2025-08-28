import { Alert } from "@/types/equipment";
import { useState } from "react";

interface RecentAlertsProps {
  alerts: Alert[];
  onViewAll: () => void;
}

export function RecentAlerts({ alerts, onViewAll }: RecentAlertsProps) {
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);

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

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'fas fa-exclamation-triangle';
      case 'MAJOR': return 'fas fa-exclamation-circle';
      case 'MINOR': return 'fas fa-info-circle';
      case 'RESOLVED': return 'fas fa-check-circle';
      default: return 'fas fa-bell';
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const alertTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - alertTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'À l\'instant';
    if (diffInMinutes < 60) return `Il y a ${diffInMinutes} min`;
    if (diffInMinutes < 1440) return `Il y a ${Math.floor(diffInMinutes / 60)}h`;
    
    return alertTime.toLocaleDateString('fr-FR', { 
      day: '2-digit', 
      month: '2-digit',
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getWhatsAppStatus = (alert: Alert) => {
    if (alert.whatsappSent) {
      return {
        icon: 'fab fa-whatsapp',
        text: 'Alerte WhatsApp envoyée',
        color: 'text-green-400',
        bgColor: 'bg-green-500/10'
      };
    }
    
    if (alert.level === 'CRITICAL') {
      return {
        icon: 'fas fa-clock',
        text: 'En attente d\'envoi WhatsApp',
        color: 'text-yellow-400',
        bgColor: 'bg-yellow-500/10'
      };
    }
    
    return {
      icon: 'fas fa-info-circle',
      text: 'Pas d\'alerte WhatsApp requise',
      color: 'text-gray-400',
      bgColor: 'bg-gray-500/10'
    };
  };

  const toggleAlertExpansion = (alertId: string) => {
    setExpandedAlert(expandedAlert === alertId ? null : alertId);
  };

  return (
    <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="recent-alerts-panel">
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <i className="fas fa-bell text-red-400 mr-3"></i>
            <h3 className="text-lg font-semibold text-white">Alertes Récentes</h3>
            <span className="ml-3 bg-red-500/10 text-red-400 text-xs px-2 py-1 rounded">
              {alerts.filter(a => !a.resolved).length} actives
            </span>
          </div>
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
            <p className="text-gray-500 text-sm">Le système fonctionne normalement</p>
          </div>
        ) : (
          alerts.slice(0, 4).map((alert) => (
            <div 
              key={alert.id} 
              className={`border rounded-lg transition-all duration-200 ${getLevelColor(alert.level)} ${
                expandedAlert === alert.id ? 'ring-2 ring-blue-500/50' : ''
              }`}
              data-testid={`alert-item-${alert.id}`}
            >
              <div className="p-3">
                <div className="flex items-start space-x-3">
                  <div className={`w-2 h-2 ${getDotColor(alert.level)} rounded-full mt-2 flex-shrink-0`}></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <i className={`${getLevelIcon(alert.level)} ${getLevelTextColor(alert.level)}`}></i>
                        <span className={`text-sm font-medium ${getLevelTextColor(alert.level)}`} data-testid={`alert-level-${alert.id}`}>
                          {alert.level}
                        </span>
                      </div>
                      <span className="text-gray-400 text-xs" data-testid={`alert-time-${alert.id}`}>
                        {formatTime(alert.timestamp)}
                      </span>
                    </div>
                    
                    <p className="text-white text-sm mb-2" data-testid={`alert-message-${alert.id}`}>
                      {alert.message}
                    </p>
                    
                    {/* WhatsApp Status */}
                    <div className="flex items-center space-x-3 mb-2">
                      {(() => {
                        const whatsappStatus = getWhatsAppStatus(alert);
                        return (
                          <span className={`text-xs px-2 py-1 rounded ${whatsappStatus.bgColor} ${whatsappStatus.color}`}>
                            <i className={`${whatsappStatus.icon} mr-1`}></i>
                            {whatsappStatus.text}
                          </span>
                        );
                      })()}
                      
                      {alert.level === 'CRITICAL' && (
                        <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded">
                          <i className="fas fa-exclamation-triangle mr-1"></i>
                          Intervention immédiate
                        </span>
                      )}
                    </div>
                    
                    {/* AI Analysis Preview */}
                    {alert.aiAnalysis && (
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-2 mb-2">
                        <div className="flex items-start space-x-2">
                          <i className="fas fa-robot text-blue-400 mt-0.5 flex-shrink-0"></i>
                          <div className="flex-1">
                            <p className="text-xs text-blue-400 font-medium mb-1">Analyse IA</p>
                            <p className="text-xs text-gray-300 leading-relaxed">
                              {expandedAlert === alert.id 
                                ? alert.aiAnalysis 
                                : alert.aiAnalysis.length > 100 
                                  ? `${alert.aiAnalysis.substring(0, 100)}...` 
                                  : alert.aiAnalysis
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Expand/Collapse Button */}
                    {alert.aiAnalysis && alert.aiAnalysis.length > 100 && (
                      <button
                        onClick={() => toggleAlertExpansion(alert.id)}
                        className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        {expandedAlert === alert.id ? 'Réduire' : 'Voir plus'}
                        <i className={`fas fa-chevron-${expandedAlert === alert.id ? 'up' : 'down'} ml-1`}></i>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
        
        {/* View All Button for Mobile */}
        {alerts.length > 4 && (
          <div className="text-center pt-2">
            <button 
              className="text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors"
              onClick={onViewAll}
            >
              Voir {alerts.length - 4} autres alertes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
