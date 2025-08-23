import { useQuery } from "@tanstack/react-query";

interface AIAnalysis {
  maintenancePredictions: Array<{
    equipment: string;
    prediction: string;
    daysUntil: number;
  }>;
  patterns: string[];
  recommendations: string[];
}

export function AIAnalysisPanel() {
  const { data: analysis, isLoading } = useQuery<AIAnalysis>({
    queryKey: ['/api/ai/predictions'],
    refetchInterval: 60000, // Refresh every minute
  });

  const formatLastUpdate = () => {
    return new Date().toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getDaysColor = (days: number) => {
    if (days <= 1) return 'text-red-400';
    if (days <= 3) return 'text-yellow-400';
    return 'text-green-400';
  };

  if (isLoading) {
    return (
      <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="ai-analysis-panel">
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-purple-500/10 rounded-lg flex items-center justify-center mr-3">
              <i className="fas fa-brain text-purple-400"></i>
            </div>
            <h3 className="text-lg font-semibold text-white">Analyse IA</h3>
          </div>
        </div>
        <div className="p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-700 rounded w-1/2"></div>
            <div className="h-4 bg-gray-700 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="ai-analysis-panel">
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-purple-500/10 rounded-lg flex items-center justify-center mr-3">
              <i className="fas fa-brain text-purple-400"></i>
            </div>
            <h3 className="text-lg font-semibold text-white">Analyse IA</h3>
          </div>
          <div className="text-xs text-gray-400" data-testid="ai-last-update">
            Mise à jour: {formatLastUpdate()}
          </div>
        </div>
      </div>
      
      <div className="p-4 space-y-4">
        {/* Maintenance Predictions */}
        <div className="bg-dark-surface-2 rounded-lg p-4" data-testid="maintenance-predictions">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium text-sm">Prédictions de Maintenance</h4>
            <span className="bg-blue-500/10 text-blue-400 text-xs px-2 py-1 rounded">IA Active</span>
          </div>
          <div className="space-y-2">
            {analysis?.maintenancePredictions.map((prediction, index) => (
              <div key={index} className="flex items-center justify-between" data-testid={`prediction-${index}`}>
                <span className="text-gray-300 text-sm">{prediction.equipment} - {prediction.prediction}</span>
                <span className={`text-xs ${getDaysColor(prediction.daysUntil)}`}>
                  Dans {prediction.daysUntil} jour{prediction.daysUntil !== 1 ? 's' : ''}
                </span>
              </div>
            )) || (
              <p className="text-gray-400 text-sm">Aucune prédiction disponible</p>
            )}
          </div>
        </div>
        
        {/* Detected Patterns */}
        <div className="bg-dark-surface-2 rounded-lg p-4" data-testid="detected-patterns">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium text-sm">Patterns Détectés</h4>
            <span className="bg-green-500/10 text-green-400 text-xs px-2 py-1 rounded">Stable</span>
          </div>
          <div className="space-y-2">
            {analysis?.patterns.map((pattern, index) => (
              <p key={index} className="text-gray-300 text-sm" data-testid={`pattern-${index}`}>
                <i className="fas fa-chart-line text-blue-400 mr-2"></i>
                {pattern}
              </p>
            )) || (
              <p className="text-gray-400 text-sm">Aucun pattern détecté</p>
            )}
          </div>
        </div>
        
        {/* AI Recommendations */}
        <div className="bg-dark-surface-2 rounded-lg p-4" data-testid="ai-recommendations">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium text-sm">Recommandations</h4>
            <span className="bg-purple-500/10 text-purple-400 text-xs px-2 py-1 rounded">IA Conseil</span>
          </div>
          <div className="space-y-2">
            {analysis?.recommendations.map((recommendation, index) => (
              <p key={index} className="text-gray-300 text-sm" data-testid={`recommendation-${index}`}>
                • {recommendation}
              </p>
            )) || (
              <p className="text-gray-400 text-sm">Aucune recommandation disponible</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
