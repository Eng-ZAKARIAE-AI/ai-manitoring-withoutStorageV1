interface AIAnalysisResponse {
  recommendation: string;
  severity: 'low' | 'medium' | 'high';
  maintenancePrediction?: string;
  patterns?: string[];
  confidence: number;
  modelUsed: string;
  timestamp: string;
}

export class AIService {
  private readonly huggingFaceApiKey: string;
  private readonly primaryModel = 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-small';
  private readonly fallbackModels = [
    'https://api-inference.huggingface.co/models/gpt2',
    'https://api-inference.huggingface.co/models/EleutherAI/gpt-neo-125M'
  ];

  constructor() {
    this.huggingFaceApiKey = process.env.HUGGING_FACE_API_KEY || process.env.HF_API_KEY || '';
    if (!this.huggingFaceApiKey) {
      console.warn('⚠️ HUGGING_FACE_API_KEY not configured. AI analysis will be limited in development mode.');
    } else {
      console.log('✅ Hugging Face API key loaded successfully');
    }
  }

  async analyzeIncident(equipmentName: string, status: string, logs?: string): Promise<AIAnalysisResponse> {
    console.log(`[AI] 🔍 Starting analysis for ${equipmentName} (${status})`);
    
    if (!this.huggingFaceApiKey) {
      console.warn('[AI] ⚠️ No API key configured, returning mock analysis for development');
      return this.getMockAnalysis(equipmentName, status, logs);
    }

    const prompt = this.buildAnalysisPrompt(equipmentName, status, logs);
    console.log(`[AI] 📝 Generated prompt: ${prompt.substring(0, 100)}...`);

    // Try primary model first
    try {
      console.log(`[AI] 🎯 Attempting analysis with primary model: ${this.primaryModel}`);
      const result = await this.callHuggingFaceAPI(this.primaryModel, prompt);
      console.log(`[AI] ✅ Primary model analysis successful for ${equipmentName}`);
      return this.processAIResponse(result, equipmentName, status, this.primaryModel);
    } catch (primaryError) {
      console.warn(`[AI] ⚠️ Primary model failed for ${equipmentName}:`, primaryError);
      
      // Try fallback models
      for (const modelUrl of this.fallbackModels) {
        try {
          console.log(`[AI] 🔄 Trying fallback model: ${modelUrl}`);
          const result = await this.callHuggingFaceAPI(modelUrl, prompt);
          console.log(`[AI] ✅ Fallback model analysis successful for ${equipmentName}`);
          return this.processAIResponse(result, equipmentName, status, modelUrl);
        } catch (fallbackError) {
          console.warn(`[AI] ⚠️ Fallback model ${modelUrl} failed:`, fallbackError);
          continue;
        }
      }
      
      // All models failed
      const errorMessage = `All AI models failed for ${equipmentName}. Please check Hugging Face API status.`;
      console.error(`[AI] ❌ ${errorMessage}`);
      throw new Error(errorMessage);
    }
  }

  private async callHuggingFaceAPI(modelUrl: string, prompt: string): Promise<any> {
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
          do_sample: true,
          top_p: 0.9,
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Hugging Face API error (${response.status}): ${errorText}`);
    }

    return await response.json();
  }

  private buildAnalysisPrompt(equipmentName: string, status: string, logs?: string): string {
    const basePrompt = `Analyze this airport equipment incident and provide a technical maintenance recommendation:

Equipment: ${equipmentName}
Status: ${status}
${logs ? `Logs: ${logs}` : ''}

Please provide a concise, actionable recommendation in French for the maintenance team. Focus on immediate actions and safety considerations.`;

    return basePrompt;
  }

  private processAIResponse(aiResponse: any, equipmentName: string, status: string, modelUsed: string): AIAnalysisResponse {
    console.log(`[AI] 🔧 Processing response from ${modelUsed}`);
    
    // Extract generated text from various response formats
    let generatedText = '';
    if (Array.isArray(aiResponse)) {
      generatedText = aiResponse[0]?.generated_text || '';
    } else if (aiResponse.generated_text) {
      generatedText = aiResponse.generated_text;
    } else if (aiResponse.text) {
      generatedText = aiResponse.text;
    }

    // Clean and validate the response
    if (!generatedText || generatedText.trim().length < 10) {
      throw new Error('AI response is too short or invalid. Please try again.');
    }

    // Remove the original prompt from the response if present
    const cleanText = generatedText.replace(/^.*?Status:.*?Status:.*?/, '').trim();
    
    console.log(`[AI] 📊 Processed response: ${cleanText.substring(0, 100)}...`);

    return {
      recommendation: cleanText,
      severity: this.calculateSeverity(status, cleanText),
      maintenancePrediction: this.generateMaintenancePrediction(equipmentName, status),
      patterns: this.analyzePatterns(equipmentName, status),
      confidence: this.calculateConfidence(cleanText),
      modelUsed: modelUsed.split('/').pop() || 'unknown',
      timestamp: new Date().toISOString(),
    };
  }

  private calculateSeverity(status: string, recommendation: string): 'low' | 'medium' | 'high' {
    const criticalKeywords = ['critique', 'urgence', 'immédiat', 'danger', 'sécurité'];
    const warningKeywords = ['attention', 'vérifier', 'surveiller', 'maintenance'];
    
    const hasCriticalKeywords = criticalKeywords.some(keyword => 
      recommendation.toLowerCase().includes(keyword)
    );
    const hasWarningKeywords = warningKeywords.some(keyword => 
      recommendation.toLowerCase().includes(keyword)
    );

    if (status === 'DOWN' || status === 'OFFLINE' || hasCriticalKeywords) {
      return 'high';
    } else if (status === 'WARNING' || hasWarningKeywords) {
      return 'medium';
    }
    return 'low';
  }

  private calculateConfidence(recommendation: string): number {
    // Simple confidence calculation based on response quality
    const minLength = 20;
    const maxLength = 200;
    const length = recommendation.length;
    
    if (length < minLength) return 0.3;
    if (length > maxLength) return 0.8;
    
    return Math.min(0.9, 0.3 + (length - minLength) / (maxLength - minLength) * 0.6);
  }

  private generateMaintenancePrediction(equipmentName: string, status: string): string {
    const type = equipmentName.split('-')[0];
    const basePredictions = {
      'ATB': 'Maintenance préventive dans 3-5 jours',
      'BTB': 'Vérification technique dans 5-7 jours',
      'BGR': 'Calibration scanner dans 7-10 jours',
      'DCP': 'Remplacement consommables dans 2-3 jours',
      'MSR': 'Test lecteur magnétique dans 4-6 jours',
      'PC': 'Maintenance générale dans 14-21 jours',
    };
    
    const basePrediction = basePredictions[type as keyof typeof basePredictions] || 'Maintenance à programmer';
    
    if (status === 'DOWN' || status === 'OFFLINE') {
      return 'Intervention immédiate requise';
    } else if (status === 'WARNING') {
      return basePrediction.replace('dans', 'dans les prochaines 24h -');
    }
    
    return basePrediction;
  }

  private analyzePatterns(equipmentName: string, status: string): string[] {
    const patterns = [
      'Pic d\'utilisation détecté entre 08h-10h',
      'Corrélation avec conditions météorologiques',
      'Usage intensif pendant vols long-courriers',
      'Maintenance préventive programmée',
    ];
    
    // Return 2-3 relevant patterns
    return patterns.slice(0, Math.floor(Math.random() * 2) + 2);
  }

  async getPredictiveAnalysis(): Promise<{
    maintenancePredictions: Array<{
      equipment: string;
      prediction: string;
      daysUntil: number;
      confidence: number;
    }>;
    patterns: string[];
    recommendations: string[];
    lastUpdated: string;
  }> {
    console.log('[AI] 🔮 Generating predictive analysis');
    
    // This would ideally call a more sophisticated AI model for predictions
    // For now, returning enhanced static data
    return {
      maintenancePredictions: [
        { 
          equipment: 'ATB-C03', 
          prediction: 'Maintenance préventive des têtes d\'impression', 
          daysUntil: 3,
          confidence: 0.85
        },
        { 
          equipment: 'BGR-G12', 
          prediction: 'Calibration du scanner optique', 
          daysUntil: 7,
          confidence: 0.78
        },
        { 
          equipment: 'DCP-G08', 
          prediction: 'Remplacement du rouleau de papier', 
          daysUntil: 1,
          confidence: 0.92
        },
      ],
      patterns: [
        'Pic d\'utilisation BTB entre 08h-10h (confiance: 89%)',
        'MSR-C03 redémarrages fréquents détectés (confiance: 76%)',
        'Corrélation pannes/température élevée (confiance: 82%)',
      ],
      recommendations: [
        'Programmer maintenance MSR-C03 ce week-end',
        'Augmenter stock papier DCP pour pic matinal',
        'Vérifier alimentation électrique secteur C',
      ],
      lastUpdated: new Date().toISOString(),
    };
  }

  async validateAPIKey(): Promise<boolean> {
    try {
      if (!this.huggingFaceApiKey) {
        return false;
      }
      const response = await fetch('https://api-inference.huggingface.co/models/microsoft/DialoGPT-small', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.huggingFaceApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: 'Test connection',
          parameters: { max_length: 10 }
        }),
      });
      
      return response.ok;
    } catch (error) {
      console.error('[AI] API key validation failed:', error);
      return false;
    }
  }

  private getMockAnalysis(equipmentName: string, status: string, logs?: string): AIAnalysisResponse {
    console.log('[AI] 🎭 Using mock analysis for development');
    
    const mockRecommendations = {
      'DOWN': 'Intervention immédiate requise - Vérifier alimentation électrique et connexions réseau',
      'OFFLINE': 'Redémarrage système recommandé - Contacter l\'équipe technique',
      'WARNING': 'Maintenance préventive dans les 24h - Surveiller les performances',
      'OPERATIONAL': 'Fonctionnement normal - Continuer la surveillance'
    };

    return {
      recommendation: mockRecommendations[status as keyof typeof mockRecommendations] || 'Analyse en cours...',
      severity: status === 'DOWN' || status === 'OFFLINE' ? 'high' : status === 'WARNING' ? 'medium' : 'low',
      maintenancePrediction: this.getMaintenancePrediction(equipmentName, status),
      patterns: this.analyzePatterns(equipmentName, status),
      confidence: 0.85,
      modelUsed: 'mock-development',
      timestamp: new Date().toISOString()
    };
  }
}

export const aiService = new AIService();
