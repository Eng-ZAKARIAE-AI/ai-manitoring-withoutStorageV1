interface WhatsAppMessage {
  to: string;
  message: string;
  equipmentName?: string;
  alertLevel?: string;
}

interface WhatsAppResponse {
  success: boolean;
  messageId?: string;
  error?: string;
  timestamp: string;
  recipient: string;
}

export class WhatsAppService {
  private readonly accountSid: string;
  private readonly authToken: string;
  private readonly whatsappNumber: string;
  private readonly targetNumbers: string[];

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
    this.whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';
    this.targetNumbers = (process.env.TECHNICIAN_WHATSAPP_NUMBERS || '').split(',').filter(Boolean);
    
    if (!this.accountSid || !this.authToken) {
      console.warn('⚠️ TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN not configured. WhatsApp notifications will be limited in development mode.');
    }
    
    if (this.targetNumbers.length === 0) {
      console.warn('⚠️ No technician WhatsApp numbers configured. Alerts will not be sent.');
    }
    
    console.log('✅ Twilio credentials loaded successfully');
    console.log(`📱 WhatsApp number: ${this.whatsappNumber}`);
    console.log(`👥 Target numbers: ${this.targetNumbers.length > 0 ? this.targetNumbers.join(', ') : 'None configured'}`);
  }

  async sendAlert(alert: WhatsAppMessage): Promise<WhatsAppResponse> {
    console.log(`[WhatsApp] 📤 Starting alert dispatch for ${alert.equipmentName || 'unknown equipment'}`);
    
    if (!this.accountSid || !this.authToken) {
      console.warn('[WhatsApp] ⚠️ No Twilio credentials configured, returning mock response for development');
      return this.getMockWhatsAppResponse(alert);
    }

    if (this.targetNumbers.length === 0) {
      const errorMsg = 'No recipient numbers configured for WhatsApp alerts';
      console.error(`[WhatsApp] ❌ ${errorMsg}`);
      return {
        success: false,
        error: errorMsg,
        timestamp: new Date().toISOString(),
        recipient: 'none'
      };
    }

    try {
      const twilio = await import('twilio');
      const client = twilio.default(this.accountSid, this.authToken);
      
      const messageBody = this.formatAlertMessage(alert);
      console.log(`[WhatsApp] 📝 Formatted message: ${messageBody.substring(0, 100)}...`);
      
      const results: WhatsAppResponse[] = [];
      
      // Send to all configured technicians
      for (const recipient of this.targetNumbers) {
        try {
          console.log(`[WhatsApp] 📤 Sending to: ${recipient}`);
          
          const message = await client.messages.create({
            body: messageBody,
            from: this.whatsappNumber,
            to: `whatsapp:${recipient}`,
          });
          
          console.log(`[WhatsApp] ✅ Message sent successfully to ${recipient}, SID: ${message.sid}`);
          
          results.push({
            success: true,
            messageId: message.sid,
            timestamp: new Date().toISOString(),
            recipient
          });
          
        } catch (recipientError) {
          console.error(`[WhatsApp] ❌ Failed to send to ${recipient}:`, recipientError);
          results.push({
            success: false,
            error: recipientError instanceof Error ? recipientError.message : 'Unknown error',
            timestamp: new Date().toISOString(),
            recipient
          });
        }
      }
      
      // Check if at least one message was sent successfully
      const successCount = results.filter(r => r.success).length;
      const totalCount = results.length;
      
      console.log(`[WhatsApp] 📊 Alert dispatch completed: ${successCount}/${totalCount} successful`);
      
      if (successCount === 0) {
        return {
          success: false,
          error: 'All recipients failed to receive the message',
          timestamp: new Date().toISOString(),
          recipient: 'all'
        };
      }
      
      // Return success response with first successful result
      const firstSuccess = results.find(r => r.success);
      return firstSuccess!;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      console.error('[WhatsApp] ❌ Critical error during alert dispatch:', error);
      
      return {
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
        recipient: 'unknown'
      };
    }
  }

  private formatAlertMessage(alert: WhatsAppMessage): string {
    const timestamp = new Date().toLocaleString('fr-FR', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const urgencyEmoji = this.getUrgencyEmoji(alert.alertLevel);
    const urgencyText = this.getUrgencyText(alert.alertLevel);
    
    return `🛩️ ALERTE AÉROPORT ${urgencyEmoji}

📍 Équipement: ${alert.equipmentName || 'Non spécifié'}
⚠️ Niveau: ${urgencyText}
📝 Message: ${alert.message}
🕒 Heure: ${timestamp}
🏢 Aéroport: Charles de Gaulle

Intervention requise par l'équipe technique.
Système: AeroGuard AI Monitor

---
Ce message est envoyé automatiquement.
Ne pas répondre à ce numéro.`;
  }

  private getUrgencyEmoji(level?: string): string {
    switch (level) {
      case 'CRITICAL':
        return '🚨';
      case 'MAJOR':
        return '⚠️';
      case 'MINOR':
        return 'ℹ️';
      default:
        return '📋';
    }
  }

  private getUrgencyText(level?: string): string {
    switch (level) {
      case 'CRITICAL':
        return 'CRITIQUE - Intervention immédiate';
      case 'MAJOR':
        return 'MAJEUR - Intervention dans l\'heure';
      case 'MINOR':
        return 'MINEUR - Intervention programmée';
      default:
        return 'INFORMATION';
    }
  }

  async sendCriticalAlert(equipmentName: string, message: string): Promise<WhatsAppResponse> {
    console.log(`[WhatsApp] 🚨 Sending critical alert for ${equipmentName}`);
    return this.sendAlert({
      to: '',
      message,
      equipmentName,
      alertLevel: 'CRITICAL',
    });
  }

  async sendMaintenanceReminder(equipmentName: string, maintenanceType: string, daysUntil: number): Promise<WhatsAppResponse> {
    const message = `Maintenance programmée: ${maintenanceType} pour ${equipmentName} dans ${daysUntil} jour(s)`;
    
    console.log(`[WhatsApp] 🔧 Sending maintenance reminder for ${equipmentName}`);
    return this.sendAlert({
      to: '',
      message,
      equipmentName,
      alertLevel: 'MINOR',
    });
  }

  async testConnection(): Promise<{ success: boolean; message: string; details?: any }> {
    console.log('[WhatsApp] 🧪 Testing Twilio connection...');
    
    try {
      if (this.targetNumbers.length === 0) {
        return {
          success: false,
          message: 'No recipient numbers configured for testing'
        };
      }
      
      const testResult = await this.sendAlert({
        to: this.targetNumbers[0],
        message: 'Test de connexion WhatsApp - AeroGuard AI Monitor\n\nCeci est un message de test pour vérifier la connectivité du système.',
        alertLevel: 'MINOR',
      });
      
      if (testResult.success) {
        console.log('[WhatsApp] ✅ Connection test successful');
        return {
          success: true,
          message: 'WhatsApp connection test successful',
          details: {
            messageId: testResult.messageId,
            recipient: testResult.recipient,
            timestamp: testResult.timestamp
          }
        };
      } else {
        console.log('[WhatsApp] ❌ Connection test failed');
        return {
          success: false,
          message: 'WhatsApp connection test failed',
          details: {
            error: testResult.error,
            recipient: testResult.recipient
          }
        };
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[WhatsApp] ❌ Connection test error:', error);
      
      return {
        success: false,
        message: `Connection test error: ${errorMessage}`
      };
    }
  }

  async validateCredentials(): Promise<boolean> {
    try {
      const twilio = await import('twilio');
      const client = twilio.default(this.accountSid, this.authToken);
      
      // Try to fetch account info to validate credentials
      const account = await client.api.accounts(this.accountSid).fetch();
      console.log(`[WhatsApp] ✅ Twilio credentials validated for account: ${account.friendlyName}`);
      return true;
    } catch (error) {
      console.error('[WhatsApp] ❌ Twilio credentials validation failed:', error);
      return false;
    }
  }

  getServiceStatus(): {
    configured: boolean;
    recipientCount: number;
    whatsappNumber: string;
    lastTest?: string;
  } {
    return {
      configured: !!(this.accountSid && this.authToken),
      recipientCount: this.targetNumbers.length,
      whatsappNumber: this.whatsappNumber,
    };
  }

  private getMockWhatsAppResponse(alert: WhatsAppMessage): WhatsAppResponse {
    console.log('[WhatsApp] 🎭 Using mock response for development');
    
    return {
      success: true,
      messageId: `mock_${Date.now()}`,
      timestamp: new Date().toISOString(),
      recipient: 'development-mode'
    };
  }
}

export const whatsappService = new WhatsAppService();
