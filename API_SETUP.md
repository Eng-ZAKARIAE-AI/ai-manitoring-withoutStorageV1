# AeroGuard API Setup Guide

## Overview

AeroGuard uses two main external APIs for enhanced functionality:

1. **Hugging Face API** - For AI-powered incident analysis
2. **Twilio API** - For WhatsApp notifications

## Current Status

✅ **Project is running without API keys** - The system works with fallback logic  
⚠️ **AI Analysis** - Using simulated responses  
⚠️ **WhatsApp Alerts** - Using simulated notifications  

## Setup Instructions

### Step 1: Create Environment File

Copy the example environment file:
```bash
cp env.example .env
```

### Step 2: Hugging Face API Setup (Optional)

**Purpose**: AI-powered incident analysis and recommendations

1. Go to [Hugging Face](https://huggingface.co/settings/tokens)
2. Create an account or sign in
3. Generate a new API token
4. Add to your `.env` file:
   ```
   HUGGING_FACE_API_KEY=your_token_here
   ```

**Benefits**:
- Real AI analysis of equipment incidents
- Intelligent maintenance recommendations
- Pattern recognition in equipment failures

### Step 3: Twilio WhatsApp Setup (Optional)

**Purpose**: Send critical alerts to technicians via WhatsApp

1. Go to [Twilio Console](https://console.twilio.com/)
2. Create an account or sign in
3. Get your Account SID and Auth Token
4. Set up WhatsApp Sandbox (free tier)
5. Add to your `.env` file:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid_here
   TWILIO_AUTH_TOKEN=your_auth_token_here
   TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
   TECHNICIAN_WHATSAPP_NUMBERS=+33612345678,+33687654321
   ```

**Benefits**:
- Real-time critical alerts to technicians
- Automated incident notifications
- Maintenance reminders

## Environment Variables Reference

| Variable | Required | Purpose | Default |
|----------|----------|---------|---------|
| `HUGGING_FACE_API_KEY` | No | AI analysis | Fallback logic |
| `TWILIO_ACCOUNT_SID` | No | WhatsApp API | Simulation |
| `TWILIO_AUTH_TOKEN` | No | WhatsApp API | Simulation |
| `TWILIO_WHATSAPP_NUMBER` | No | Sender number | Sandbox number |
| `TECHNICIAN_WHATSAPP_NUMBERS` | No | Recipients | Empty |
| `PORT` | No | Server port | 5000 |
| `NODE_ENV` | No | Environment | development |

## Testing API Integration

### Test AI Analysis
```bash
curl -X POST http://localhost:5000/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{"equipmentName": "ATB-C01", "status": "DOWN"}'
```

### Test WhatsApp Connection
```bash
curl -X POST http://localhost:5000/api/whatsapp/test
```

## Current Fallback Behavior

### Without Hugging Face API:
- ✅ Equipment status monitoring works
- ✅ Alert generation works
- ⚠️ AI analysis uses predefined rules
- ✅ Dashboard displays all data

### Without Twilio API:
- ✅ All monitoring features work
- ✅ Alert tracking works
- ⚠️ WhatsApp notifications are simulated
- ✅ Critical alerts are logged but not sent

## Next Steps

1. **Start with Hugging Face** - Free tier available, easy setup
2. **Add Twilio later** - Requires phone number verification
3. **Test thoroughly** - Ensure fallback logic works
4. **Monitor usage** - Track API calls and costs

## Troubleshooting

### Common Issues:
- **API key not found**: Check `.env` file exists and variables are correct
- **WhatsApp not working**: Verify Twilio sandbox setup and phone numbers
- **AI analysis errors**: Check Hugging Face API quota and model availability

### Support:
- Hugging Face: [Documentation](https://huggingface.co/docs)
- Twilio: [WhatsApp API Guide](https://www.twilio.com/docs/whatsapp)
- Project Issues: Check the project repository
