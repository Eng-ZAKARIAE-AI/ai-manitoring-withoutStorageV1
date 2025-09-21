import React, { useState, useMemo } from 'react';
import { Equipment, EquipmentStatus, EquipmentArea } from '@/types/equipment';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  MapPin, 
  Activity, 
  BarChart3, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  WifiOff,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Info
} from 'lucide-react';

interface EquipmentMapVisualizationProps {
  equipment: Equipment[];
  className?: string;
}

interface MapEquipment extends Equipment {
  x: number;
  y: number;
  zone: string;
}

const areaLayouts = {
  CHECK_IN: {
    title: 'Check-In Area',
    icon: MapPin,
    color: 'bg-blue-100 border-blue-300',
    zones: [
      { name: 'Counter 1-3', x: 20, y: 30, width: 60, height: 20 },
      { name: 'Counter 4-6', x: 20, y: 60, width: 60, height: 20 },
      { name: 'Security', x: 90, y: 45, width: 30, height: 20 }
    ]
  },
  BOARDING: {
    title: 'Boarding Area',
    icon: Activity,
    color: 'bg-green-100 border-green-300',
    zones: [
      { name: 'Gates 8-12', x: 20, y: 20, width: 40, height: 25 },
      { name: 'Gates 13-15', x: 70, y: 20, width: 30, height: 25 },
      { name: 'Security Check', x: 20, y: 55, width: 80, height: 15 }
    ]
  },
  BACKOFFICE: {
    title: 'Back Office',
    icon: BarChart3,
    color: 'bg-purple-100 border-purple-300',
    zones: [
      { name: 'Main Office', x: 20, y: 30, width: 60, height: 30 },
      { name: 'Server Room', x: 90, y: 30, width: 30, height: 30 }
    ]
  }
};

const statusColors = {
  UP: 'bg-green-500 border-green-600',
  DOWN: 'bg-red-500 border-red-600',
  WARNING: 'bg-yellow-500 border-yellow-600',
  OFFLINE: 'bg-gray-500 border-gray-600'
};

const statusIcons = {
  UP: CheckCircle,
  DOWN: XCircle,
  WARNING: AlertTriangle,
  OFFLINE: WifiOff
};

export function EquipmentMapVisualization({ 
  equipment, 
  className = '' 
}: EquipmentMapVisualizationProps) {
  const [selectedArea, setSelectedArea] = useState<EquipmentArea>('CHECK_IN');
  const [zoom, setZoom] = useState(1);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  
  // WebSocket connection for real-time updates
  const { equipment: wsEquipment } = useWebSocket();
  
  // Use WebSocket data if available, otherwise use props
  const realTimeEquipment = wsEquipment.length > 0 ? wsEquipment : equipment;

  // Assign positions to equipment based on their area and type
  const mapEquipment = useMemo(() => {
    return realTimeEquipment.map((eq, index) => {
      const area = eq.area as EquipmentArea;
      const layout = areaLayouts[area];
      
      // Simple positioning logic - in a real app, you'd have actual coordinates
      const zoneIndex = index % layout.zones.length;
      const zone = layout.zones[zoneIndex];
      
      return {
        ...eq,
        x: zone.x + (index * 10) % (zone.width - 20) + 10,
        y: zone.y + (index * 8) % (zone.height - 16) + 8,
        zone: zone.name
      } as MapEquipment;
    });
  }, [realTimeEquipment]);

  // Filter equipment by selected area
  const areaEquipment = useMemo(() => {
    return mapEquipment.filter(eq => eq.area === selectedArea);
  }, [mapEquipment, selectedArea]);

  // Calculate area statistics
  const areaStats = useMemo(() => {
    const total = areaEquipment.length;
    const statusCount = {
      UP: areaEquipment.filter(eq => eq.status === 'UP').length,
      DOWN: areaEquipment.filter(eq => eq.status === 'DOWN').length,
      WARNING: areaEquipment.filter(eq => eq.status === 'WARNING').length,
      OFFLINE: areaEquipment.filter(eq => eq.status === 'OFFLINE').length
    };
    
    const availability = total > 0 ? (statusCount.UP / total) * 100 : 0;
    
    return { total, statusCount, availability };
  }, [areaEquipment]);

  const AreaIcon = areaLayouts[selectedArea].icon;
  const layout = areaLayouts[selectedArea];

  const handleEquipmentClick = (eq: Equipment) => {
    setSelectedEquipment(eq);
    setShowDetails(true);
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedEquipment(null);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-2xl font-bold">Equipment Map</h2>
          <p className="text-gray-600">Real-time visualization of equipment locations</p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Area selector */}
          <div className="flex space-x-2">
            {Object.entries(areaLayouts).map(([areaKey, areaConfig]) => {
              const Icon = areaConfig.icon;
              return (
                <Button
                  key={areaKey}
                  variant={selectedArea === areaKey ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedArea(areaKey as EquipmentArea)}
                  className="flex items-center space-x-2"
                >
                  <Icon className="w-4 h-4" />
                  <span>{areaConfig.title}</span>
                </Button>
              );
            })}
          </div>
          
          {/* Zoom controls */}
          <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setZoom(Math.min(2, zoom + 0.1))}
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Area statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{areaStats.total}</div>
            <div className="text-sm text-gray-500">Total Equipment</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{areaStats.statusCount.UP}</div>
            <div className="text-sm text-gray-500">Operational</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{areaStats.statusCount.DOWN}</div>
            <div className="text-sm text-gray-500">Critical</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{areaStats.availability.toFixed(1)}%</div>
            <div className="text-sm text-gray-500">Availability</div>
          </CardContent>
        </Card>
      </div>

      {/* Map visualization */}
      <Card className={`${layout.color} border-2`}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AreaIcon className="w-6 h-6" />
            <span>{layout.title}</span>
            <Badge variant="outline">{areaStats.total} equipment</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative w-full h-96 bg-white rounded-lg border-2 border-gray-300 overflow-hidden">
            {/* Map container with zoom */}
            <div 
              className="relative w-full h-full"
              style={{ 
                transform: `scale(${zoom})`,
                transformOrigin: 'top left'
              }}
            >
              {/* Zone areas */}
              {layout.zones.map((zone, index) => (
                <div
                  key={index}
                  className="absolute border-2 border-dashed border-gray-400 bg-gray-50 bg-opacity-30"
                  style={{
                    left: `${zone.x}%`,
                    top: `${zone.y}%`,
                    width: `${zone.width}%`,
                    height: `${zone.height}%`
                  }}
                >
                  <div className="absolute -top-6 left-0 text-xs font-medium text-gray-600 bg-white px-2 py-1 rounded">
                    {zone.name}
                  </div>
                </div>
              ))}

              {/* Equipment markers */}
              {areaEquipment.map((eq) => {
                const StatusIcon = statusIcons[eq.status as EquipmentStatus];
                const isSelected = selectedEquipment?.id === eq.id;
                
                return (
                  <div
                    key={eq.id}
                    className={`
                      absolute w-8 h-8 rounded-full border-2 cursor-pointer
                      transition-all duration-300 hover:scale-110
                      ${statusColors[eq.status as EquipmentStatus]}
                      ${isSelected ? 'ring-4 ring-blue-400 ring-opacity-50' : ''}
                      ${eq.status === 'UP' ? 'animate-pulse' : ''}
                      ${eq.status === 'DOWN' ? 'animate-ping' : ''}
                    `}
                    style={{
                      left: `${eq.x}%`,
                      top: `${eq.y}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                    onClick={() => handleEquipmentClick(eq)}
                    title={`${eq.name} - ${eq.status}`}
                  >
                    <StatusIcon className="w-4 h-4 text-white absolute inset-0 m-auto" />
                    
                    {/* Equipment label */}
                    <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      {eq.name}
                    </div>
                  </div>
                );
              })}

              {/* Legend */}
              <div className="absolute bottom-4 right-4 bg-white bg-opacity-90 p-3 rounded-lg border">
                <div className="text-sm font-medium mb-2">Status Legend</div>
                <div className="space-y-1">
                  {Object.entries(statusIcons).map(([status, Icon]) => (
                    <div key={status} className="flex items-center space-x-2 text-xs">
                      <div className={`w-3 h-3 rounded-full ${statusColors[status as EquipmentStatus]}`}>
                        <Icon className="w-3 h-3 text-white" />
                      </div>
                      <span className="capitalize">{status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Equipment details modal */}
      {showDetails && selectedEquipment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Equipment Details</span>
                <Button variant="ghost" size="sm" onClick={closeDetails}>
                  ×
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">Name:</span>
                  <span>{selectedEquipment.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Type:</span>
                  <span>{selectedEquipment.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Location:</span>
                  <span>{selectedEquipment.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Status:</span>
                  <Badge variant={
                    selectedEquipment.status === 'UP' ? 'default' :
                    selectedEquipment.status === 'DOWN' ? 'destructive' :
                    selectedEquipment.status === 'WARNING' ? 'secondary' :
                    'outline'
                  }>
                    {selectedEquipment.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Uptime:</span>
                  <span>{selectedEquipment.uptime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Last Update:</span>
                  <span>{new Date(selectedEquipment.lastUpdate).toLocaleString()}</span>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={closeDetails}>
                  Close
                </Button>
                <Button>
                  <Info className="w-4 h-4 mr-2" />
                  View Full Details
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
