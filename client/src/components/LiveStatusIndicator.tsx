import React, { useState, useEffect } from 'react';
import { Equipment, EquipmentStatus } from '@/types/equipment';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  WifiOff,
  Activity,
  Clock,
  TrendingUp,
  Zap
} from 'lucide-react';

interface LiveStatusIndicatorProps {
  equipment: Equipment;
  className?: string;
  showDetails?: boolean;
}

const statusConfig = {
  UP: {
    icon: CheckCircle,
    color: 'text-green-600',
    bgColor: 'bg-green-100',
    borderColor: 'border-green-300',
    pulseColor: 'bg-green-500',
    label: 'Operational'
  },
  DOWN: {
    icon: XCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-100',
    borderColor: 'border-red-300',
    pulseColor: 'bg-red-500',
    label: 'Critical'
  },
  WARNING: {
    icon: AlertTriangle,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
    borderColor: 'border-yellow-300',
    pulseColor: 'bg-yellow-500',
    label: 'Warning'
  },
  OFFLINE: {
    icon: WifiOff,
    color: 'text-gray-600',
    bgColor: 'bg-gray-100',
    borderColor: 'border-gray-300',
    pulseColor: 'bg-gray-500',
    label: 'Offline'
  }
};

export function LiveStatusIndicator({ 
  equipment, 
  className = '',
  showDetails = true 
}: LiveStatusIndicatorProps) {
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date(equipment.lastUpdate));
  const [isUpdating, setIsUpdating] = useState(false);
  
  const config = statusConfig[equipment.status as EquipmentStatus];
  const StatusIcon = config.icon;

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setLastUpdate(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Animate status changes
  useEffect(() => {
    setIsUpdating(true);
    const timer = setTimeout(() => setIsUpdating(false), 1000);
    return () => clearTimeout(timer);
  }, [equipment.status]);

  const formatUptime = (uptime: string) => {
    return uptime.replace('%', '');
  };

  const getUptimeColor = (uptime: string) => {
    const value = parseFloat(formatUptime(uptime));
    if (value >= 99) return 'text-green-600';
    if (value >= 95) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getTimeSinceUpdate = () => {
    const now = new Date();
    const diff = now.getTime() - lastUpdate.getTime();
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  return (
    <Card className={`
      transition-all duration-500 ease-in-out
      ${config.bgColor} ${config.borderColor} border-2
      ${isUpdating ? 'scale-105 shadow-lg' : 'hover:shadow-md'}
      ${className}
    `}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          {/* Status indicator with pulse animation */}
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className={`
                w-4 h-4 rounded-full ${config.pulseColor} 
                ${equipment.status === 'UP' ? 'animate-pulse' : ''}
                ${equipment.status === 'DOWN' ? 'animate-ping' : ''}
                ${equipment.status === 'WARNING' ? 'animate-bounce' : ''}
              `} />
              <StatusIcon className={`
                absolute inset-0 w-4 h-4 ${config.color}
                ${isUpdating ? 'animate-spin' : ''}
              `} />
            </div>
            
            <div>
              <h3 className="font-semibold text-sm">{equipment.name}</h3>
              <p className="text-xs text-gray-500">{equipment.type}</p>
            </div>
          </div>

          {/* Status badge */}
          <Badge 
            variant={
              equipment.status === 'UP' ? 'default' :
              equipment.status === 'DOWN' ? 'destructive' :
              equipment.status === 'WARNING' ? 'secondary' :
              'outline'
            }
            className={`
              transition-all duration-300
              ${isUpdating ? 'animate-pulse' : ''}
            `}
          >
            {equipment.status}
          </Badge>
        </div>

        {showDetails && (
          <div className="mt-3 space-y-2">
            {/* Location */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600">Location:</span>
              <span className="font-medium">{equipment.location}</span>
            </div>

            {/* Uptime with color coding */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <span className="text-gray-600">Uptime:</span>
              </div>
              <span className={`font-medium ${getUptimeColor(equipment.uptime)}`}>
                {equipment.uptime}
              </span>
            </div>

            {/* Last update time */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-gray-500" />
                <span className="text-gray-600">Updated:</span>
              </div>
              <span className="font-medium text-gray-700">
                {getTimeSinceUpdate()}
              </span>
            </div>

            {/* Real-time activity indicator */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1">
                <Activity className="w-3 h-3 text-blue-500" />
                <span className="text-gray-600">Status:</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className={`
                  w-2 h-2 rounded-full ${config.pulseColor}
                  ${equipment.status === 'UP' ? 'animate-pulse' : ''}
                `} />
                <span className="font-medium">{config.label}</span>
              </div>
            </div>
          </div>
        )}

        {/* Live indicator */}
        <div className="mt-2 flex items-center justify-center">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <Zap className="w-3 h-3 text-yellow-500 animate-pulse" />
            <span>LIVE</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Compact version for use in lists or grids
export function CompactLiveStatusIndicator({ 
  equipment, 
  className = '' 
}: LiveStatusIndicatorProps) {
  const config = statusConfig[equipment.status as EquipmentStatus];
  const StatusIcon = config.icon;

  return (
    <div className={`
      flex items-center space-x-2 p-2 rounded-lg
      ${config.bgColor} ${config.borderColor} border
      transition-all duration-300 hover:shadow-sm
      ${className}
    `}>
      <div className="relative">
        <div className={`
          w-3 h-3 rounded-full ${config.pulseColor}
          ${equipment.status === 'UP' ? 'animate-pulse' : ''}
          ${equipment.status === 'DOWN' ? 'animate-ping' : ''}
        `} />
        <StatusIcon className={`
          absolute inset-0 w-3 h-3 ${config.color}
        `} />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{equipment.name}</div>
        <div className="text-xs text-gray-500 truncate">{equipment.location}</div>
      </div>
      
      <Badge 
        variant={
          equipment.status === 'UP' ? 'default' :
          equipment.status === 'DOWN' ? 'destructive' :
          equipment.status === 'WARNING' ? 'secondary' :
          'outline'
        }
        className="text-xs"
      >
        {equipment.status}
      </Badge>
    </div>
  );
}
