import { Equipment } from "@/types/equipment";

interface TopBarProps {
  equipment: Equipment[];
  unreadAlerts: number;
  onNotificationsClick: () => void;
}

export function TopBar({ equipment, unreadAlerts, onNotificationsClick }: TopBarProps) {
  const equipmentStats = {
    up: equipment.filter(eq => eq.status === 'UP').length,
    down: equipment.filter(eq => eq.status === 'DOWN').length,
    warning: equipment.filter(eq => eq.status === 'WARNING').length,
  };

  return (
    <header className="bg-dark-surface border-b border-gray-700 h-16 flex items-center justify-between px-6">
      <div className="flex items-center space-x-6">
        <h2 className="text-xl font-semibold text-white">Dashboard Principal</h2>
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center">
            <div className="w-2 h-2 bg-status-up rounded-full mr-2"></div>
            <span className="text-green-400 font-medium" data-testid="stats-up">{equipmentStats.up}</span>
            <span className="text-gray-400 ml-1">UP</span>
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-status-down rounded-full mr-2"></div>
            <span className="text-red-400 font-medium" data-testid="stats-down">{equipmentStats.down}</span>
            <span className="text-gray-400 ml-1">DOWN</span>
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-status-warning rounded-full mr-2"></div>
            <span className="text-yellow-400 font-medium" data-testid="stats-warning">{equipmentStats.warning}</span>
            <span className="text-gray-400 ml-1">WARNING</span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        {/* Real-time indicator */}
        <div className="flex items-center text-sm text-gray-400">
          <div className="w-2 h-2 bg-status-up rounded-full mr-2 animate-pulse"></div>
          <span>Temps réel</span>
        </div>
        
        {/* Notification Bell */}
        <button 
          className="relative p-2 text-gray-400 hover:text-white transition-colors" 
          onClick={onNotificationsClick}
          data-testid="button-notifications"
        >
          <i className="fas fa-bell text-lg"></i>
          {unreadAlerts > 0 && (
            <span 
              className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center"
              data-testid="notification-count"
            >
              {unreadAlerts}
            </span>
          )}
        </button>
        
        {/* User Menu */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary-blue rounded-full flex items-center justify-center">
            <i className="fas fa-user text-sm"></i>
          </div>
          <span className="text-sm text-gray-300" data-testid="user-name">ZAKARIAE EL HADDOUCHI</span>
        </div>
      </div>
    </header>
  );
}
