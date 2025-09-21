import React, { useState, useEffect, useMemo } from 'react';
import { Equipment, EquipmentStatus, EquipmentArea } from '@/types/equipment';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Wifi, 
  WifiOff,
  MapPin,
  Clock,
  TrendingUp,
  BarChart3,
  Grid3X3,
  List
} from 'lucide-react';

interface RealTimeEquipmentVisualizationProps {
  equipment: Equipment[];
  className?: string;
}

interface EquipmentStatusCount {
  UP: number;
  DOWN: number;
  WARNING: number;
  OFFLINE: number;
}

interface AreaStatus {
  area: EquipmentArea;
  equipment: Equipment[];
  statusCount: EquipmentStatusCount;
  availability: number;
}

const statusColors = {
  UP: 'bg-green-500',
  DOWN: 'bg-red-500',
  WARNING: 'bg-yellow-500',
  OFFLINE: 'bg-gray-500'
};

const statusIcons = {
  UP: CheckCircle,
  DOWN: XCircle,
  WARNING: AlertTriangle,
  OFFLINE: WifiOff
};

const areaColors = {
  CHECK_IN: 'bg-blue-100 border-blue-300',
  BOARDING: 'bg-green-100 border-green-300',
  BACKOFFICE: 'bg-purple-100 border-purple-300'
};

const areaIcons = {
  CHECK_IN: MapPin,
  BOARDING: Activity,
  BACKOFFICE: BarChart3
};

export function RealTimeEquipmentVisualization({ 
  equipment, 
  className = '' 
}: RealTimeEquipmentVisualizationProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'chart'>('grid');
  const [selectedArea, setSelectedArea] = useState<EquipmentArea | 'ALL'>('ALL');
  const [realTimeData, setRealTimeData] = useState<Equipment[]>(equipment);
  
  // WebSocket connection for real-time updates
  const { equipment: wsEquipment } = useWebSocket();
  
  // Update real-time data when WebSocket data changes
  useEffect(() => {
    if (wsEquipment.length > 0) {
      setRealTimeData(wsEquipment);
    }
  }, [wsEquipment]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = realTimeData.length;
    const statusCount: EquipmentStatusCount = {
      UP: realTimeData.filter(eq => eq.status === 'UP').length,
      DOWN: realTimeData.filter(eq => eq.status === 'DOWN').length,
      WARNING: realTimeData.filter(eq => eq.status === 'WARNING').length,
      OFFLINE: realTimeData.filter(eq => eq.status === 'OFFLINE').length
    };
    
    const availability = total > 0 ? (statusCount.UP / total) * 100 : 0;
    
    return { total, statusCount, availability };
  }, [realTimeData]);

  // Group equipment by area
  const areaData = useMemo(() => {
    const areas: Record<EquipmentArea, AreaStatus> = {
      CHECK_IN: { area: 'CHECK_IN', equipment: [], statusCount: { UP: 0, DOWN: 0, WARNING: 0, OFFLINE: 0 }, availability: 0 },
      BOARDING: { area: 'BOARDING', equipment: [], statusCount: { UP: 0, DOWN: 0, WARNING: 0, OFFLINE: 0 }, availability: 0 },
      BACKOFFICE: { area: 'BACKOFFICE', equipment: [], statusCount: { UP: 0, DOWN: 0, WARNING: 0, OFFLINE: 0 }, availability: 0 }
    };

    realTimeData.forEach(eq => {
      if (areas[eq.area as EquipmentArea]) {
        areas[eq.area as EquipmentArea].equipment.push(eq);
        areas[eq.area as EquipmentArea].statusCount[eq.status as EquipmentStatus]++;
      }
    });

    // Calculate availability for each area
    Object.values(areas).forEach(area => {
      const total = area.equipment.length;
      area.availability = total > 0 ? (area.statusCount.UP / total) * 100 : 0;
    });

    return areas;
  }, [realTimeData]);

  // Filter equipment based on selected area
  const filteredEquipment = useMemo(() => {
    if (selectedArea === 'ALL') {
      return realTimeData;
    }
    return realTimeData.filter(eq => eq.area === selectedArea);
  }, [realTimeData, selectedArea]);

  const StatusIndicator = ({ status, size = 'md' }: { status: EquipmentStatus; size?: 'sm' | 'md' | 'lg' }) => {
    const Icon = statusIcons[status];
    const sizeClasses = {
      sm: 'w-3 h-3',
      md: 'w-4 h-4',
      lg: 'w-6 h-6'
    };
    
    return (
      <div className={`flex items-center justify-center rounded-full ${statusColors[status]} ${sizeClasses[size]} animate-pulse`}>
        <Icon className={`${sizeClasses[size]} text-white`} />
      </div>
    );
  };

  const EquipmentCard = ({ eq }: { eq: Equipment }) => {
    const StatusIcon = statusIcons[eq.status as EquipmentStatus];
    const AreaIcon = areaIcons[eq.area as EquipmentArea];
    
    return (
      <Card className={`transition-all duration-300 hover:shadow-lg ${
        eq.status === 'DOWN' ? 'border-red-300 bg-red-50' :
        eq.status === 'WARNING' ? 'border-yellow-300 bg-yellow-50' :
        eq.status === 'OFFLINE' ? 'border-gray-300 bg-gray-50' :
        'border-green-300 bg-green-50'
      }`}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-2">
              <StatusIcon className={`w-5 h-5 ${
                eq.status === 'UP' ? 'text-green-600' :
                eq.status === 'DOWN' ? 'text-red-600' :
                eq.status === 'WARNING' ? 'text-yellow-600' :
                'text-gray-600'
              }`} />
              <div>
                <h3 className="font-semibold text-sm">{eq.name}</h3>
                <p className="text-xs text-gray-500">{eq.type}</p>
              </div>
            </div>
            <StatusIndicator status={eq.status as EquipmentStatus} size="sm" />
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs">
              <AreaIcon className="w-3 h-3 text-gray-500" />
              <span className="text-gray-600">{eq.location}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <span className="text-xs font-medium">{eq.uptime}</span>
              </div>
              <Badge variant={
                eq.status === 'UP' ? 'default' :
                eq.status === 'DOWN' ? 'destructive' :
                eq.status === 'WARNING' ? 'secondary' :
                'outline'
              } className="text-xs">
                {eq.status}
              </Badge>
            </div>
            
            <div className="flex items-center space-x-1 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              <span>Updated {new Date(eq.lastUpdate).toLocaleTimeString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const StatusChart = () => (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {Object.entries(stats.statusCount).map(([status, count]) => (
        <Card key={status} className="text-center">
          <CardContent className="p-4">
            <div className="flex items-center justify-center mb-2">
              <StatusIndicator status={status as EquipmentStatus} size="lg" />
            </div>
            <div className="text-2xl font-bold">{count}</div>
            <div className="text-sm text-gray-500 capitalize">{status}</div>
            <div className="text-xs text-gray-400">
              {stats.total > 0 ? `${((count / stats.total) * 100).toFixed(1)}%` : '0%'}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const AreaOverview = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {Object.entries(areaData).map(([areaKey, area]) => {
        const AreaIcon = areaIcons[areaKey as EquipmentArea];
        const total = area.equipment.length;
        
        return (
          <Card 
            key={areaKey}
            className={`cursor-pointer transition-all duration-300 hover:shadow-lg ${
              areaColors[areaKey as EquipmentArea]
            } ${selectedArea === areaKey ? 'ring-2 ring-blue-500' : ''}`}
            onClick={() => setSelectedArea(areaKey as EquipmentArea)}
          >
            <CardContent className="p-4">
              <div className="flex items-center space-x-2 mb-3">
                <AreaIcon className="w-5 h-5 text-gray-600" />
                <h3 className="font-semibold">{areaKey.replace('_', ' ')}</h3>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Equipment:</span>
                  <span className="font-medium">{total}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span>Availability:</span>
                  <span className={`font-medium ${
                    area.availability >= 95 ? 'text-green-600' :
                    area.availability >= 80 ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {area.availability.toFixed(1)}%
                  </span>
                </div>
                
                <div className="flex space-x-1">
                  {Object.entries(area.statusCount).map(([status, count]) => (
                    <div
                      key={status}
                      className={`flex-1 h-2 rounded-full ${statusColors[status as EquipmentStatus]}`}
                      style={{ opacity: count > 0 ? 1 : 0.3 }}
                      title={`${status}: ${count}`}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header with stats and controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h2 className="text-2xl font-bold">Real-Time Equipment Status</h2>
          <p className="text-gray-600">Live monitoring of {stats.total} equipment items</p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Global availability indicator */}
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full animate-pulse ${
              stats.availability >= 95 ? 'bg-green-500' :
              stats.availability >= 80 ? 'bg-yellow-500' :
              'bg-red-500'
            }`} />
            <span className="text-sm font-medium">
              Global: {stats.availability.toFixed(1)}%
            </span>
          </div>
          
          {/* View mode toggle */}
          <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'chart' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('chart')}
            >
              <BarChart3 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Area filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedArea === 'ALL' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedArea('ALL')}
        >
          All Areas ({stats.total})
        </Button>
        {Object.entries(areaData).map(([areaKey, area]) => (
          <Button
            key={areaKey}
            variant={selectedArea === areaKey ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedArea(areaKey as EquipmentArea)}
          >
            {areaKey.replace('_', ' ')} ({area.equipment.length})
          </Button>
        ))}
      </div>

      {/* Status chart */}
      {viewMode === 'chart' && <StatusChart />}

      {/* Area overview */}
      {viewMode === 'grid' && <AreaOverview />}

      {/* Equipment visualization */}
      <Tabs defaultValue="grid" value={viewMode} onValueChange={(value) => setViewMode(value as any)}>
        <TabsContent value="grid" className="mt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredEquipment.map((eq) => (
              <EquipmentCard key={eq.id} eq={eq} />
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="list" className="mt-0">
          <div className="space-y-2">
            {filteredEquipment.map((eq) => (
              <Card key={eq.id} className="transition-all duration-300 hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <StatusIndicator status={eq.status as EquipmentStatus} />
                      <div>
                        <h3 className="font-semibold">{eq.name}</h3>
                        <p className="text-sm text-gray-500">{eq.type} • {eq.location}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="text-sm font-medium">{eq.uptime}</div>
                        <div className="text-xs text-gray-500">Uptime</div>
                      </div>
                      <Badge variant={
                        eq.status === 'UP' ? 'default' :
                        eq.status === 'DOWN' ? 'destructive' :
                        eq.status === 'WARNING' ? 'secondary' :
                        'outline'
                      }>
                        {eq.status}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* No equipment message */}
      {filteredEquipment.length === 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <WifiOff className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Equipment Found</h3>
            <p className="text-gray-500">
              {selectedArea === 'ALL' 
                ? 'No equipment is currently being monitored.'
                : `No equipment found in ${selectedArea.replace('_', ' ')} area.`
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
