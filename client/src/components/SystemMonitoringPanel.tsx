import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useMonitoring } from '@/hooks/useMonitoring';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Cpu, 
  HardDrive, 
  Clock,
  Wifi,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Zap,
  RefreshCw
} from 'lucide-react';

export function SystemMonitoringPanel() {
  const { metrics, alerts, isLoading, error, refreshMetrics, refreshAlerts, resolveAlert } = useMonitoring();

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (value: number, threshold: number) => {
    return value > threshold ? 'text-red-600' : value > threshold * 0.8 ? 'text-yellow-600' : 'text-green-600';
  };

  const getCircuitBreakerStatus = (metrics: any) => {
    if (metrics.currentState === 'OPEN') return { status: 'OPEN', color: 'text-red-600', icon: XCircle };
    if (metrics.currentState === 'HALF_OPEN') return { status: 'HALF_OPEN', color: 'text-yellow-600', icon: AlertTriangle };
    return { status: 'CLOSED', color: 'text-green-600', icon: CheckCircle };
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="w-6 h-6 animate-spin mr-2" />
            <span>Loading system metrics...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !metrics) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center text-red-600">
            <XCircle className="w-6 h-6 mr-2" />
            <span>Failed to load system metrics</span>
            <Button 
              variant="outline" 
              size="sm" 
              className="ml-4"
              onClick={refreshMetrics}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">System Monitoring</h2>
          <p className="text-gray-600">Real-time system performance and health</p>
        </div>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={refreshMetrics}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Metrics
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={refreshAlerts}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Alerts
          </Button>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CPU Usage */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center text-sm font-medium">
              <Cpu className="w-4 h-4 mr-2" />
              CPU Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getStatusColor(metrics.current.cpu, 80)}`}>
                  {metrics.current.cpu.toFixed(1)}%
                </span>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <Progress value={metrics.current.cpu} className="h-2" />
              <div className="text-xs text-gray-500">
                Avg: {metrics.averages.cpu.toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center text-sm font-medium">
              <HardDrive className="w-4 h-4 mr-2" />
              Memory Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getStatusColor(metrics.current.memory, 85)}`}>
                  {metrics.current.memory.toFixed(1)}%
                </span>
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <Progress value={metrics.current.memory} className="h-2" />
              <div className="text-xs text-gray-500">
                Avg: {metrics.averages.memory.toFixed(1)}%
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Response Time */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center text-sm font-medium">
              <Clock className="w-4 h-4 mr-2" />
              Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getStatusColor(metrics.current.responseTime, 1000)}`}>
                  {metrics.current.responseTime.toFixed(0)}ms
                </span>
                <CheckCircle className="w-4 h-4 text-green-500" />
              </div>
              <div className="text-xs text-gray-500">
                Target: &lt; 200ms
              </div>
            </div>
          </CardContent>
        </Card>

        {/* WebSocket Connections */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center text-sm font-medium">
              <Wifi className="w-4 h-4 mr-2" />
              WebSocket
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-blue-600">
                  {metrics.current.websocketConnections}
                </span>
                <Zap className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-xs text-gray-500">
                Active connections
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Circuit Breakers Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BarChart3 className="w-5 h-5 mr-2" />
            Circuit Breakers Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(metrics.circuitBreakers).map(([name, breakerMetrics]) => {
              const status = getCircuitBreakerStatus(breakerMetrics);
              const Icon = status.icon;
              
              return (
                <div key={name} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-5 h-5 ${status.color}`} />
                    <div>
                      <div className="font-medium">{name}</div>
                      <div className="text-sm text-gray-500">
                        {breakerMetrics.totalRequests} requests
                      </div>
                    </div>
                  </div>
                  <Badge variant={status.status === 'OPEN' ? 'destructive' : status.status === 'HALF_OPEN' ? 'secondary' : 'default'}>
                    {status.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Active Alerts ({alerts.filter(a => !a.resolved).length})
            </div>
            <Badge variant="outline">
              {metrics.alerts.total} total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {alerts.filter(a => !a.resolved).length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p>No active alerts</p>
              <p className="text-sm">System is running smoothly</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts
                .filter(a => !a.resolved)
                .slice(0, 5)
                .map((alert) => (
                  <div key={alert.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                    <div className={`w-3 h-3 rounded-full mt-2 ${getSeverityColor(alert.severity)}`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">{alert.message}</div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={alert.severity === 'critical' ? 'destructive' : 'secondary'}>
                            {alert.severity.toUpperCase()}
                          </Badge>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => resolveAlert(alert.id)}
                          >
                            Resolve
                          </Button>
                        </div>
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {alert.type} • {new Date(alert.timestamp).toLocaleString()}
                      </div>
                      {alert.details && (
                        <div className="text-xs text-gray-400 mt-1">
                          {JSON.stringify(alert.details)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
