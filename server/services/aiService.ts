interface AIAnalysisResponse {
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  maintenancePrediction?: string;
  patterns?: string[];
}

export class AIService {
  private readonly huggingFaceApiKey: string;
  private readonly modelUrls = [
    'https://api-inference.huggingface.co/models/microsoft/DialoGPT-small',
    'https://api-inference.huggingface.co/models/gpt2',
    'https://api-inference.huggingface.co/models/EleutherAI/gpt-neo-125M'
  ];

  constructor() {
    this.huggingFaceApiKey = process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY || '';
    if (!this.huggingFaceApiKey) {
      console.warn('Hugging Face API key not found. AI analysis will use fallback logic.');
    } else {
      console.log('✅ Hugging Face API key loaded successfully');
    }
  }

  async analyzeIncident(equipmentName: string, status: string, logs?: string): Promise<AIAnalysisResponse> {
    if (!this.huggingFaceApiKey) {
      console.warn(`[AI] No API key available, using fallback for ${equipmentName}`);
      return this.getFallbackAnalysis(equipmentName, status);
    }

    try {
      console.log(`[AI] Analyzing incident for ${equipmentName} (${status})`);
      
      const prompt = `Airport equipment ${equipmentName} status: ${status}. Provide technical maintenance recommendation.`;
      
      // Try each model in the fallback chain
      for (const modelUrl of this.modelUrls) {
        try {
          console.log(`[AI] Trying model: ${modelUrl}`);
          
          const response = await fetch(modelUrl, {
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

          if (response.ok) {
            const result = await response.json();
            console.log(`[AI] Successfully analyzed ${equipmentName} with model: ${modelUrl}`);
            return this.processAIResponse(result, equipmentName, status);
          } else {
            console.warn(`[AI] Model ${modelUrl} failed with status: ${response.status}`);
          }
        } catch (modelError) {
          console.warn(`[AI] Model ${modelUrl} failed:`, modelError);
          continue; // Try next model
        }
      }
      
      // If all models fail, throw error to trigger fallback
      throw new Error('All AI models failed');
      
    } catch (error) {
      console.error(`[AI] All models failed for ${equipmentName}:`, error);
      console.log(`[AI] Falling back to predefined logic for ${equipmentName}`);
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
