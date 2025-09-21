import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiClient } from "@/lib/api";

export default function AIAnalysisPage() {
  const [activeSection, setActiveSection] = useState('ai');
  const [showNotifications, setShowNotifications] = useState(false);
  const [equipmentName, setEquipmentName] = useState('');
  const [equipmentStatus, setEquipmentStatus] = useState('DOWN');
  const [logs, setLogs] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const { data: aiStatus, isLoading: statusLoading } = useQuery({
    queryKey: ['/api/ai/status'],
    queryFn: () => apiClient.getAIStatus(),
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

  const handleAnalyze = async () => {
    if (!equipmentName.trim()) {
      alert('Veuillez saisir le nom de l\'équipement');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await apiClient.analyzeIncident(equipmentName, equipmentStatus, logs || undefined);
      setAnalysisResult(result);
    } catch (error) {
      console.error('Failed to analyze incident:', error);
      alert('Erreur lors de l\'analyse. Veuillez réessayer.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'HIGH': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'MEDIUM': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'LOW': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-400';
    if (confidence >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  if (statusLoading) {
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
            <p className="text-gray-400">Chargement du statut IA...</p>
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
          unreadAlerts={alerts.filter(a => !a.resolved).length}
          onNotificationsClick={() => setShowNotifications(true)}
        />
        
        <main className="flex-1 overflow-y-auto p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Analyse IA</h1>
            <p className="text-gray-400">Intelligence artificielle pour l'analyse d'incidents et la prédiction</p>
          </div>

          {/* AI Status */}
          <Card className="bg-dark-surface border-gray-700 mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <i className="fas fa-robot text-blue-400 mr-3"></i>
                Statut du Service IA
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${aiStatus?.status === 'ONLINE' ? 'bg-green-400' : 'bg-red-400'}`}></div>
                  <div>
                    <p className="text-white font-medium">Statut</p>
                    <p className="text-gray-400 text-sm">{aiStatus?.status || 'INCONNU'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-white font-medium">Modèle</p>
                  <p className="text-gray-400 text-sm">{aiStatus?.model || 'Hugging Face'}</p>
                </div>
                <div>
                  <p className="text-white font-medium">Temps de réponse</p>
                  <p className="text-gray-400 text-sm">{aiStatus?.responseTime || 'N/A'} ms</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="analysis" className="space-y-6">
            <TabsList className="bg-dark-surface border-gray-700">
              <TabsTrigger value="analysis" className="text-white">Analyse d'Incident</TabsTrigger>
              <TabsTrigger value="predictions" className="text-white">Prédictions</TabsTrigger>
              <TabsTrigger value="history" className="text-white">Historique</TabsTrigger>
            </TabsList>

            <TabsContent value="analysis" className="space-y-6">
              {/* Manual Analysis Form */}
              <Card className="bg-dark-surface border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Analyse Manuelle d'Incident</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="equipment-name" className="text-white">Nom de l'Équipement</Label>
                      <Input
                        id="equipment-name"
                        placeholder="Ex: Kiosque Check-in A1"
                        value={equipmentName}
                        onChange={(e) => setEquipmentName(e.target.value)}
                        className="bg-dark-surface-2 border-gray-600 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="equipment-status" className="text-white">Statut</Label>
                      <select
                        id="equipment-status"
                        value={equipmentStatus}
                        onChange={(e) => setEquipmentStatus(e.target.value)}
                        className="w-full bg-dark-surface-2 border border-gray-600 text-white rounded-md px-3 py-2 mt-1"
                      >
                        <option value="DOWN">En Panne</option>
                        <option value="WARNING">Avertissement</option>
                        <option value="UP">Opérationnel</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="logs" className="text-white">Logs (Optionnel)</Label>
                    <Textarea
                      id="logs"
                      placeholder="Collez les logs d'erreur ici pour une analyse plus précise..."
                      value={logs}
                      onChange={(e) => setLogs(e.target.value)}
                      className="bg-dark-surface-2 border-gray-600 text-white mt-1 min-h-[100px]"
                    />
                  </div>
                  
                  <Button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing || !equipmentName.trim()}
                    className="w-full"
                  >
                    {isAnalyzing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Analyse en cours...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-brain mr-2"></i>
                        Analyser l'Incident
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Analysis Result */}
              {analysisResult && (
                <Card className="bg-dark-surface border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center">
                      <i className="fas fa-chart-line text-green-400 mr-3"></i>
                      Résultat de l'Analyse
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-gray-400 text-sm">Sévérité</p>
                        <Badge className={getSeverityColor(analysisResult.severity)}>
                          {analysisResult.severity}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Confiance</p>
                        <p className={`text-lg font-semibold ${getConfidenceColor(analysisResult.confidence)}`}>
                          {analysisResult.confidence}%
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 text-sm">Temps d'analyse</p>
                        <p className="text-white">{analysisResult.analysisTime}ms</p>
                      </div>
                    </div>
                    
                    <div>
                      <p className="text-gray-400 text-sm mb-2">Recommandations</p>
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                        <p className="text-white">{analysisResult.recommendations}</p>
                      </div>
                    </div>
                    
                    {analysisResult.rootCause && (
                      <div>
                        <p className="text-gray-400 text-sm mb-2">Cause Racine Probable</p>
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                          <p className="text-white">{analysisResult.rootCause}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="predictions" className="space-y-6">
              <Card className="bg-dark-surface border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <i className="fas fa-crystal-ball text-purple-400 mr-3"></i>
                    Prédictions IA
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <i className="fas fa-chart-line text-gray-400 text-4xl mb-4"></i>
                    <h3 className="text-lg font-semibold text-white mb-2">Prédictions en Développement</h3>
                    <p className="text-gray-400">
                      Les fonctionnalités de prédiction seront bientôt disponibles.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="space-y-6">
              <Card className="bg-dark-surface border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <i className="fas fa-history text-blue-400 mr-3"></i>
                    Historique des Analyses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <i className="fas fa-clock text-gray-400 text-4xl mb-4"></i>
                    <h3 className="text-lg font-semibold text-white mb-2">Historique en Développement</h3>
                    <p className="text-gray-400">
                      L'historique des analyses sera bientôt disponible.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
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
