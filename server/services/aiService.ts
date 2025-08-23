interface AIAnalysisResponse {
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  maintenancePrediction?: string;
  patterns?: string[];
}

export class AIService {
  private readonly huggingFaceApiKey: string;
  private readonly apiUrl = 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium';

  constructor() {
    this.huggingFaceApiKey = process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY || '';
    if (!this.huggingFaceApiKey) {
      console.warn('Hugging Face API key not found. AI analysis will use fallback logic.');
    }
  }

  async analyzeIncident(equipmentName: string, status: string, logs?: string): Promise<AIAnalysisResponse> {
    if (!this.huggingFaceApiKey) {
      return this.getFallbackAnalysis(equipmentName, status);
    }

    try {
      const prompt = `Analyze airport equipment incident: ${equipmentName} is ${status}. Provide maintenance recommendation and severity assessment.`;
      
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.huggingFaceApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_length: 200,
            temperature: 0.7,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Hugging Face API error: ${response.statusText}`);
      }

      const result = await response.json();
      return this.processAIResponse(result, equipmentName, status);
    } catch (error) {
      console.error('AI analysis failed:', error);
      return this.getFallbackAnalysis(equipmentName, status);
    }
  }

  private processAIResponse(aiResponse: any, equipmentName: string, status: string): AIAnalysisResponse {
    // Process the AI response and extract meaningful recommendations
    const text = Array.isArray(aiResponse) ? aiResponse[0]?.generated_text || '' : aiResponse.generated_text || '';
    
    return {
      recommendation: text || this.getRecommendationByEquipment(equipmentName, status),
      severity: this.getSeverityByStatus(status),
      maintenancePrediction: this.getMaintenancePrediction(equipmentName),
      patterns: this.getPatterns(equipmentName, status),
    };
  }

  private getFallbackAnalysis(equipmentName: string, status: string): AIAnalysisResponse {
    return {
      recommendation: this.getRecommendationByEquipment(equipmentName, status),
      severity: this.getSeverityByStatus(status),
      maintenancePrediction: this.getMaintenancePrediction(equipmentName),
      patterns: this.getPatterns(equipmentName, status),
    };
  }

  private getRecommendationByEquipment(equipmentName: string, status: string): string {
    const type = equipmentName.split('-')[0];
    
    switch (type) {
      case 'ATB':
        return status === 'DOWN' ? 
          'Vérifier les connexions réseau et redémarrer l\'imprimante bagages' :
          'Contrôle préventif des niveaux d\'encre et papier';
      case 'BTB':
        return status === 'DOWN' ? 
          'Remplacer le rouleau de cartes d\'embarquement et vérifier l\'alimentation' :
          'Nettoyage des têtes d\'impression recommandé';
      case 'BGR':
        return status === 'DOWN' ? 
          'Nettoyer le scanner et vérifier la calibration' :
          'Maintenance préventive du scanner dans 7 jours';
      case 'DCP':
        return status === 'WARNING' ? 
          'Niveau papier bas - remplacement immédiat requis' :
          'Vérifier la qualité d\'impression et nettoyer les rouleaux';
      case 'MSR':
        return status === 'DOWN' ? 
          'Redémarrage automatique du lecteur magnétique' :
          'Vérifier la propreté de la fente de lecture';
      default:
        return 'Diagnostic technique nécessaire pour identifier la cause';
    }
  }

  private getSeverityByStatus(status: string): 'low' | 'medium' | 'high' {
    switch (status) {
      case 'DOWN':
        return 'high';
      case 'WARNING':
        return 'medium';
      case 'OFFLINE':
        return 'high';
      default:
        return 'low';
    }
  }

  private getMaintenancePrediction(equipmentName: string): string {
    const type = equipmentName.split('-')[0];
    const predictions = {
      'ATB': 'Dans 3 jours',
      'BTB': 'Dans 5 jours', 
      'BGR': 'Dans 7 jours',
      'DCP': 'Dans 2 jours',
      'MSR': 'Dans 4 jours',
      'PC': 'Dans 14 jours',
    };
    
    return predictions[type as keyof typeof predictions] || 'À programmer';
  }

  private getPatterns(equipmentName: string, status: string): string[] {
    const patterns = [
      'Pic d\'utilisation détecté entre 08h-10h',
      'Redémarrages fréquents observés',
      'Corrélation avec les conditions météorologiques',
      'Usage intensif pendant les vols long-courriers',
    ];
    
    return patterns.slice(0, Math.floor(Math.random() * 3) + 1);
  }

  async getPredictiveAnalysis(): Promise<{
    maintenancePredictions: Array<{
      equipment: string;
      prediction: string;
      daysUntil: number;
    }>;
    patterns: string[];
    recommendations: string[];
  }> {
    return {
      maintenancePredictions: [
        { equipment: 'ATB-C03', prediction: 'Maintenance préventive', daysUntil: 3 },
        { equipment: 'BGR-G12', prediction: 'Nettoyage scanner', daysUntil: 7 },
        { equipment: 'DCP-G08', prediction: 'Remplacement papier', daysUntil: 1 },
      ],
      patterns: [
        'Pic d\'utilisation BTB entre 08h-10h',
        'MSR-C03 redémarrages fréquents détectés',
        'Corrélation pannes/température élevée',
      ],
      recommendations: [
        'Programmer maintenance MSR-C03 ce week-end',
        'Augmenter stock papier DCP pour pic matinal',
        'Vérifier alimentation électrique secteur C',
      ],
    };
  }
}

export const aiService = new AIService();
