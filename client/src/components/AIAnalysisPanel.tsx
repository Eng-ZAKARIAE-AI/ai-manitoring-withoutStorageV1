import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

interface AIAnalysis {
  maintenancePredictions: Array<{
    equipment: string;
    prediction: string;
    daysUntil: number;
    confidence: number;
  }>;
  patterns: string[];
  recommendations: string[];
  lastUpdated: string;
}

interface AIAnalysisResponse {
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  maintenancePrediction?: string;
  patterns?: string[];
  confidence: number;
  modelUsed: string;
  timestamp: string;
}

interface AIStatus {
  status: 'operational' | 'error';
  message: string;
  timestamp: string;
}

export function AIAnalysisPanel() {
  const [selectedEquipment, setSelectedEquipment] = useState<string>('');
  const [analysisStatus, setAnalysisStatus] = useState<'idle' | 'analyzing' | 'success' | 'error'>('idle');
  const [currentAnalysis, setCurrentAnalysis] = useState<AIAnalysisResponse | null>(null);

  const { data: analysis, isLoading, error, refetch } = useQuery<AIAnalysis>({
    queryKey: ['/api/ai/predictions'],
    refetchInterval: 60000, // Refresh every minute
    retry: 3,
    retryDelay: 1000,
  });

  const { data: aiStatus } = useQuery<AIStatus>({
    queryKey: ['/api/ai/status'],
    refetchInterval: 30000, // Check status every 30 seconds
  });

  const formatLastUpdate = () => {
    if (analysis?.lastUpdated) {
      return new Date(analysis.lastUpdated).toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
      });
    }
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

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-400';
    if (confidence >= 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const getSeverityText = (severity: string) => {
    switch (severity) {
      case 'high': return 'Élevé';
      case 'medium': return 'Moyen';
      case 'low': return 'Faible';
      default: return 'Inconnu';
    }
  };

  const handleAnalyzeEquipment = async () => {
    if (!selectedEquipment) return;
    
    setAnalysisStatus('analyzing');
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          equipmentName: selectedEquipment,
          status: 'WARNING', // Default status for analysis
          logs: ''
        })
      });
      
      if (!response.ok) throw new Error('Analysis failed');
      
      const result = await response.json();
      setCurrentAnalysis(result);
      setAnalysisStatus('success');
    } catch (error) {
      console.error('AI analysis failed:', error);
      setAnalysisStatus('error');
    }
  };

  const getStatusIndicator = () => {
    if (!aiStatus) return null;
    
    const isOperational = aiStatus.status === 'operational';
    return (
      <div className={`flex items-center text-xs px-2 py-1 rounded ${
        isOperational ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
      }`}>
        <div className={`w-2 h-2 rounded-full mr-2 ${
          isOperational ? 'bg-green-400' : 'bg-red-400'
        }`}></div>
        {isOperational ? 'IA Opérationnel' : 'IA En Erreur'}
      </div>
    );
  };

  if (isLoading) {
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
            {getStatusIndicator()}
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

  if (error) {
    return (
      <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="ai-analysis-panel">
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-red-500/10 rounded-lg flex items-center justify-center mr-3">
                <i className="fas fa-exclamation-triangle text-red-400"></i>
              </div>
              <h3 className="text-lg font-semibold text-white">Analyse IA</h3>
            </div>
            {getStatusIndicator()}
          </div>
        </div>
        <div className="p-6 text-center">
          <p className="text-red-400 mb-4">Erreur lors du chargement des analyses IA</p>
          <button 
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid="ai-analysis-panel">
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-purple-500/10 rounded-lg flex items-center justify-center mr-3">
              <i className="fas fa-brain text-purple-400"></i>
            </div>
            <h3 className="text-lg font-semibold text-white">Analyse IA</h3>
          </div>
          <div className="flex items-center space-x-3">
            {getStatusIndicator()}
            <div className="text-xs text-gray-400" data-testid="ai-last-update">
              Mise à jour: {formatLastUpdate()}
            </div>
          </div>
        </div>

        {/* Equipment Analysis Input */}
        <div className="flex items-center space-x-3">
          <input
            type="text"
            placeholder="Nom de l'équipement (ex: ATB-C03)"
            value={selectedEquipment}
            onChange={(e) => setSelectedEquipment(e.target.value)}
            className="flex-1 px-3 py-2 bg-dark-surface-2 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleAnalyzeEquipment}
            disabled={!selectedEquipment || analysisStatus === 'analyzing'}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
          >
            {analysisStatus === 'analyzing' ? (
              <i className="fas fa-spinner fa-spin mr-2"></i>
            ) : (
              <i className="fas fa-magic mr-2"></i>
            )}
            Analyser
          </button>
        </div>
      </div>
      
      <div className="p-4 space-y-4">
        {/* Current Analysis Result */}
        {currentAnalysis && (
          <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-lg p-4 border border-purple-500/20">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-white font-medium text-sm">Analyse en Temps Réel</h4>
              <div className="flex items-center space-x-2">
                <span className={`text-xs px-2 py-1 rounded ${getSeverityColor(currentAnalysis.severity)}`}>
                  {getSeverityText(currentAnalysis.severity)}
                </span>
                <span className="text-xs text-gray-400">
                  Confiance: {Math.round(currentAnalysis.confidence * 100)}%
                </span>
              </div>
            </div>
            <p className="text-gray-300 text-sm mb-2">{currentAnalysis.recommendation}</p>
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Modèle: {currentAnalysis.modelUsed}</span>
              <span>{new Date(currentAnalysis.timestamp).toLocaleTimeString('fr-FR')}</span>
            </div>
          </div>
        )}

        {/* Maintenance Predictions */}
        <div className="bg-dark-surface-2 rounded-lg p-4" data-testid="maintenance-predictions">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium text-sm">Prédictions de Maintenance</h4>
            <span className="bg-blue-500/10 text-blue-400 text-xs px-2 py-1 rounded">IA Active</span>
          </div>
          <div className="space-y-2">
            {analysis?.maintenancePredictions.map((prediction, index) => (
              <div key={index} className="flex items-center justify-between" data-testid={`prediction-${index}`}>
                <div className="flex-1">
                  <span className="text-gray-300 text-sm">{prediction.equipment} - {prediction.prediction}</span>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`text-xs ${getDaysColor(prediction.daysUntil)}`}>
                      Dans {prediction.daysUntil} jour{prediction.daysUntil !== 1 ? 's' : ''}
                    </span>
                    <span className={`text-xs ${getConfidenceColor(prediction.confidence)}`}>
                      Confiance: {Math.round(prediction.confidence * 100)}%
                    </span>
                  </div>
                </div>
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
