# EAM Dashboard Integration API

This document describes how to integrate your EAM (Enterprise Asset Management) dashboard with the AeroGuard AI Monitoring System.

## Base URLs
```
General EAM: https://yourdomain.com/api/eam
SITA EAM:   https://yourdomain.com/api/sita-eam
```

## SITA EAM Dashboard Integration

**Dashboard URL:** `https://prd-eam.dashboard.sita.aero/ndr/desktop`

The SITA EAM integration provides real-time connectivity to the production SITA EAM dashboard.

## General EAM Endpoints

### 1. Webhook for Real-time Updates
**POST** `/api/eam/webhook`

Receive real-time equipment status updates from your EAM system.

#### Request Body
```json
{
  "equipmentId": "string",
  "status": "UP|DOWN|WARNING|OFFLINE",
  "message": "Optional status message",
  "level": "CRITICAL|MAJOR|MINOR",
  "metadata": {
    "temperature": 45.2,
    "pressure": 1013.25,
    "maintenanceDue": "2024-01-15"
  }
}
```

#### Required Fields
- `equipmentId`: Unique identifier for the equipment
- `status`: Current equipment status

#### Response
```json
{
  "success": true,
  "message": "EAM event processed",
  "equipment": {
    "id": "string",
    "name": "string",
    "type": "string",
    "area": "string",
    "status": "string",
    "lastUpdate": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Status Data Retrieval
**GET** `/api/eam/status`

Retrieve current equipment status and system statistics.

#### Query Parameters
- `area`: Filter by area (CHECK_IN, BOARDING, BACKOFFICE, or 'all')
- `type`: Filter by equipment type (ATB, BTB, MSR, BGR, DCP, PC, or 'all')
- `status`: Filter by status (UP, DOWN, WARNING, OFFLINE, or 'all')

#### Example Requests
```
GET /api/eam/status
GET /api/eam/status?area=CHECK_IN
GET /api/eam/status?type=ATB&status=UP
GET /api/eam/status?area=BOARDING&type=all&status=DOWN
```

#### Response
```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "equipment": [
    {
      "id": "string",
      "name": "string",
      "type": "string",
      "area": "string",
      "location": "string",
      "status": "string",
      "uptime": "string",
      "lastUpdate": "2024-01-01T00:00:00.000Z",
      "metadata": {}
    }
  ],
  "summary": {
    "total": 8,
    "up": 6,
    "down": 1,
    "warning": 1,
    "offline": 0
  },
  "systemStats": {
    "globalAvailability": "94.7%",
    "resolvedIncidents": 23,
    "avgResolutionTime": "12m",
    "whatsappAlerts": 8
  }
}
```

## SITA EAM Specific Endpoints

### 1. SITA EAM Status
**GET** `/api/sita-eam/status`

Fetch real-time equipment status directly from the SITA EAM dashboard.

#### Query Parameters
- `area`: Filter by area (CHECK_IN, BOARDING, BACKOFFICE, or 'all')
- `type`: Filter by equipment type (ATB, BTB, MSR, BGR, DCP, PC, or 'all')

#### Example Requests
```
GET /api/sita-eam/status
GET /api/sita-eam/status?area=CHECK_IN
GET /api/sita-eam/status?type=ATB
```

#### Response
```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "source": "SITA EAM Dashboard",
  "dashboardUrl": "https://prd-eam.dashboard.sita.aero/ndr/desktop",
  "equipment": [...],
  "alerts": [...],
  "summary": {
    "total": 8,
    "up": 6,
    "down": 1,
    "warning": 1,
    "offline": 0
  }
}
```

### 2. SITA EAM Data Sync
**POST** `/api/sita-eam/sync`

Synchronize equipment and alert data from SITA EAM to local storage.

#### Request Body
```json
{
  "area": "CHECK_IN",
  "type": "ATB"
}
```

#### Response
```json
{
  "success": true,
  "message": "SITA EAM sync completed",
  "equipmentSynced": 5,
  "alertsSynced": 3,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 3. SITA EAM Connection Test
**GET** `/api/sita-eam/test-connection`

Test the connection to the SITA EAM dashboard.

#### Response
```json
{
  "success": true,
  "message": "SITA EAM connection successful",
  "dashboardUrl": "https://prd-eam.dashboard.sita.aero/ndr/desktop",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Integration Examples

### JavaScript/Node.js
```javascript
// Send equipment status update to general EAM
const response = await fetch('https://yourdomain.com/api/eam/webhook', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    equipmentId: 'ATB-C01',
    status: 'DOWN',
    message: 'Equipment malfunction detected',
    level: 'CRITICAL',
    metadata: {
      errorCode: 'E001',
      sensorReading: 0.0
    }
  })
});

// Get SITA EAM status
const sitaStatus = await fetch('https://yourdomain.com/api/sita-eam/status?area=CHECK_IN');
const sitaData = await sitaStatus.json();

// Sync SITA EAM data
const syncResponse = await fetch('https://yourdomain.com/api/sita-eam/sync', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    area: 'CHECK_IN',
    type: 'ATB'
  })
});
```

### Python
```python
import requests

# Send equipment status update
data = {
    "equipmentId": "ATB-C01",
    "status": "DOWN",
    "message": "Equipment malfunction detected",
    "level": "CRITICAL"
}

response = requests.post(
    'https://yourdomain.com/api/eam/webhook',
    json=data
)

# Get SITA EAM status
sita_status = requests.get('https://yourdomain.com/api/sita-eam/status?area=CHECK_IN')
equipment_data = sita_status.json()

# Sync SITA EAM data
sync_data = {
    "area": "CHECK_IN",
    "type": "ATB"
}

sync_response = requests.post(
    'https://yourdomain.com/api/sita-eam/sync',
    json=sync_data
)
```

### cURL
```bash
# Send webhook to general EAM
curl -X POST https://yourdomain.com/api/eam/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentId": "ATB-C01",
    "status": "DOWN",
    "message": "Equipment malfunction detected"
  }'

# Get SITA EAM status
curl "https://yourdomain.com/api/sita-eam/status?area=CHECK_IN"

# Test SITA EAM connection
curl "https://yourdomain.com/api/sita-eam/test-connection"

# Sync SITA EAM data
curl -X POST https://yourdomain.com/api/sita-eam/sync \
  -H "Content-Type: application/json" \
  -d '{
    "area": "CHECK_IN",
    "type": "ATB"
  }'
```

## Real-time Updates

The system automatically:
- Creates alerts for DOWN/WARNING statuses
- Sends WhatsApp notifications (if configured)
- Updates WebSocket clients in real-time
- Logs all events for audit purposes
- Syncs data between SITA EAM and local storage

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200`: Success
- `400`: Bad Request (missing required fields)
- `500`: Internal Server Error
- `503`: Service Unavailable (SITA EAM connection failed)

Error responses include:
```json
{
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Security Considerations

- Consider implementing API key authentication for production use
- Use HTTPS for all communications
- Validate all incoming data on your EAM system before sending
- Monitor API usage and implement rate limiting if needed
- SITA EAM integration may require specific authentication credentials

## SITA EAM Configuration

The SITA EAM service is configured with:
- **Base URL**: `https://prd-eam.dashboard.sita.aero/ndr/desktop`
- **Timeout**: 30 seconds
- **User Agent**: `AeroGuard-AI-Monitor/1.0`

To configure authentication, set environment variables:
```bash
SITA_EAM_API_KEY=your_api_key
# OR
SITA_EAM_USERNAME=your_username
SITA_EAM_PASSWORD=your_password
```
