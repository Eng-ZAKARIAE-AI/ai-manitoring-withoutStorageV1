// API client with proper error handling and JSON parsing
class ApiClient {
  private baseURL: string;

  constructor() {
    // Use proxy in development, full URL in production
    this.baseURL = import.meta.env.DEV ? '' : 'http://localhost:5000';
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.baseURL}${endpoint}`;
    
    try {
      console.log(`🌐 Making API request to: ${url}`);
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      console.log(`📡 Response status: ${response.status} ${response.statusText}`);

      // Check if response is ok
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API Error ${response.status}:`, errorText);
        
        // Try to parse as JSON if possible
        try {
          const errorJson = JSON.parse(errorText);
          throw new Error(errorJson.message || errorJson.error || `HTTP ${response.status}: ${response.statusText}`);
        } catch {
          throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`);
        }
      }

      // Check content type to ensure we're getting JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error(`❌ Non-JSON response received:`, text.substring(0, 200));
        throw new Error(`Expected JSON response but got ${contentType}`);
      }

      // Parse JSON response
      const data = await response.json();
      console.log(`✅ API request successful:`, data);
      return data;

    } catch (error) {
      console.error(`❌ API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Equipment endpoints
  async getEquipment(): Promise<any[]> {
    return this.makeRequest('/api/equipment');
  }

  async getEquipmentByArea(area: string): Promise<any[]> {
    return this.makeRequest(`/api/equipment/${area}`);
  }

  async updateEquipmentStatus(id: string, status: string): Promise<any> {
    return this.makeRequest(`/api/equipment/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  // Alert endpoints
  async getAlerts(): Promise<any[]> {
    return this.makeRequest('/api/alerts');
  }

  async getAllAlerts(): Promise<any[]> {
    return this.makeRequest('/api/alerts');
  }

  async getRecentAlerts(limit: number = 10): Promise<any[]> {
    return this.makeRequest(`/api/alerts/recent?limit=${limit}`);
  }

  async getCriticalAlerts(): Promise<any[]> {
    return this.makeRequest('/api/alerts/critical');
  }

  async getAlertStats(): Promise<any> {
    return this.makeRequest('/api/alerts/stats');
  }

  async resolveAlert(id: string): Promise<any> {
    return this.makeRequest(`/api/alerts/${id}/resolve`, {
      method: 'PUT',
    });
  }

  // Stats endpoints
  async getStats(): Promise<any> {
    return this.makeRequest('/api/stats');
  }

  // Monitoring endpoints
  async getMonitoringMetrics(): Promise<any> {
    return this.makeRequest('/api/monitoring/metrics');
  }

  async getMonitoringAlerts(): Promise<any[]> {
    return this.makeRequest('/api/monitoring/alerts');
  }

  async getMonitoringHealth(): Promise<any> {
    return this.makeRequest('/api/monitoring/health');
  }

  // AI endpoints
  async analyzeIncident(equipmentName: string, status: string, logs?: string): Promise<any> {
    return this.makeRequest('/api/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({ equipmentName, status, logs }),
    });
  }

  async getAIStatus(): Promise<any> {
    return this.makeRequest('/api/ai/status');
  }

  // WhatsApp endpoints
  async testWhatsApp(): Promise<any> {
    return this.makeRequest('/api/whatsapp/test', {
      method: 'POST',
    });
  }

  async sendWhatsAppAlert(equipmentName: string, message: string, alertLevel: string): Promise<any> {
    return this.makeRequest('/api/whatsapp/alert', {
      method: 'POST',
      body: JSON.stringify({ equipmentName, message, alertLevel }),
    });
  }

  // Health check
  async getHealth(): Promise<any> {
    return this.makeRequest('/api/health');
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
