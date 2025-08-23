import { Equipment } from "@/types/equipment";

interface EquipmentAreaCardProps {
  title: string;
  icon: string;
  iconColor: string;
  equipment: Equipment[];
  onViewDetails: () => void;
}

export function EquipmentAreaCard({ title, icon, iconColor, equipment, onViewDetails }: EquipmentAreaCardProps) {
  const upCount = equipment.filter(eq => eq.status === 'UP').length;
  const upPercentage = equipment.length > 0 ? Math.round((upCount / equipment.length) * 100) : 0;
  const incidentCount = equipment.filter(eq => eq.status !== 'UP').length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UP': return 'bg-status-up';
      case 'DOWN': return 'bg-status-down';
      case 'WARNING': return 'bg-status-warning';
      case 'OFFLINE': return 'bg-status-offline';
      default: return 'bg-gray-500';
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'UP': return 'text-green-400';
      case 'DOWN': return 'text-red-400';
      case 'WARNING': return 'text-yellow-400';
      case 'OFFLINE': return 'text-gray-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="bg-dark-surface rounded-xl border border-gray-700" data-testid={`equipment-area-${title.toLowerCase()}`}>
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className={`w-10 h-10 ${iconColor} rounded-lg flex items-center justify-center mr-3`}>
              <i className={icon}></i>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="text-gray-400 text-sm">{equipment.length} équipements</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-green-400 font-medium" data-testid={`availability-${title.toLowerCase()}`}>
              {upPercentage}% UP
            </div>
            <div className="text-xs text-gray-400">
              {incidentCount} incident{incidentCount !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </div>
      
      <div className="p-4 space-y-3">
        {equipment.slice(0, 3).map((eq) => (
          <div key={eq.id} className="flex items-center justify-between p-3 bg-dark-surface-2 rounded-lg" data-testid={`equipment-item-${eq.name}`}>
            <div className="flex items-center">
              <div className={`w-3 h-3 ${getStatusColor(eq.status)} rounded-full mr-3`}></div>
              <div>
                <p className="text-white text-sm font-medium">{eq.name}</p>
                <p className="text-gray-400 text-xs">{eq.location}</p>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-xs font-medium ${getStatusTextColor(eq.status)}`} data-testid={`equipment-status-${eq.name}`}>
                {eq.status}
              </div>
              <div className="text-gray-500 text-xs">
                {eq.status === 'UP' ? eq.uptime : 'Incident actif'}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-4 border-t border-gray-700">
        <button 
          className="w-full text-primary-blue text-sm font-medium hover:text-blue-300 transition-colors"
          onClick={onViewDetails}
          data-testid={`button-view-all-${title.toLowerCase()}`}
        >
          Voir tous les équipements {title} →
        </button>
      </div>
    </div>
  );
}
