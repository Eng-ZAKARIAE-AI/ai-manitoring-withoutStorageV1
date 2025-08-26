interface WhatsAppMessage {
  to: string;
  message: string;
  equipmentName?: string;
  alertLevel?: string;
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
      console.warn('Twilio credentials not found. WhatsApp alerts will be simulated.');
    } else {
      console.log('✅ Twilio credentials loaded successfully');
      console.log(`📱 WhatsApp number: ${this.whatsappNumber}`);
      console.log(`👥 Target numbers: ${this.targetNumbers.length > 0 ? this.targetNumbers.join(', ') : 'None configured'}`);
    }
  }

  async sendAlert(alert: WhatsAppMessage): Promise<boolean> {
    if (!this.accountSid || !this.authToken) {
      console.log('[SIMULATION] WhatsApp alert would be sent:', alert);
      return true;
    }

    try {
      console.log(`[WhatsApp] Sending alert for ${alert.equipmentName || 'unknown equipment'}`);
      
      const twilio = await import('twilio');
      const client = twilio.default(this.accountSid, this.authToken);

      const recipients = this.targetNumbers.length > 0 ? this.targetNumbers : [alert.to];
      
      if (recipients.length === 0) {
        console.warn('[WhatsApp] No recipients configured, alert not sent');
        return false;
      }
      
      const messageBody = this.formatAlertMessage(alert);
      console.log(`[WhatsApp] Message body: ${messageBody.substring(0, 100)}...`);
      
      for (const recipient of recipients) {
        console.log(`[WhatsApp] Sending to: ${recipient}`);
        
        const message = await client.messages.create({
          body: messageBody,
          from: this.whatsappNumber,
          to: `whatsapp:${recipient}`,
        });
        
        console.log(`[WhatsApp] Message sent successfully, SID: ${message.sid}`);
      }

      console.log(`[WhatsApp] ✅ Alert sent successfully to ${recipients.length} recipient(s)`);
      return true;
    } catch (error) {
      console.error('[WhatsApp] ❌ Failed to send alert:', error);
      if (error instanceof Error) {
        console.error('[WhatsApp] Error details:', error.message);
      }
      return false;
    }
  }

  private formatAlertMessage(alert: WhatsAppMessage): string {
    const timestamp = new Date().toLocaleString('fr-FR');
    const urgencyEmoji = this.getUrgencyEmoji(alert.alertLevel);
    
    return `🛩️ ALERTE AÉROPORT ${urgencyEmoji}

📍 Équipement: ${alert.equipmentName || 'Non spécifié'}
⚠️ Niveau: ${alert.alertLevel || 'INFORMATION'}
📝 Message: ${alert.message}
🕒 Heure: ${timestamp}

Intervention requise par l'équipe technique.
System: Airport AI Monitor`;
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

  async sendCriticalAlert(equipmentName: string, message: string): Promise<boolean> {
    return this.sendAlert({
      to: '',
      message,
      equipmentName,
      alertLevel: 'CRITICAL',
    });
  }

  async sendMaintenanceReminder(equipmentName: string, maintenanceType: string, daysUntil: number): Promise<boolean> {
    const message = `Maintenance programmée: ${maintenanceType} pour ${equipmentName} dans ${daysUntil} jour(s)`;
    
    return this.sendAlert({
      to: '',
      message,
      equipmentName,
      alertLevel: 'MINOR',
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.sendAlert({
        to: this.targetNumbers[0] || '+33612345678',
        message: 'Test de connexion WhatsApp - Airport AI Monitor',
        alertLevel: 'MINOR',
      });
      return true;
    } catch (error) {
      console.error('WhatsApp test connection failed:', error);
      return false;
    }
  }
}

export const whatsappService = new WhatsAppService();
