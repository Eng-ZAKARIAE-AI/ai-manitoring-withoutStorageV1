import { cn } from "@/lib/utils";

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  systemStatus: string;
  lastUpdate: string;
}

export function Sidebar({ activeSection, onSectionChange, systemStatus, lastUpdate }: SidebarProps) {
  const menuItems = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: 'fas fa-tachometer-alt' },
    { id: 'checkin', label: 'Check-in', icon: 'fas fa-desktop' },
    { id: 'boarding', label: 'Embarquement', icon: 'fas fa-plane-departure' },
    { id: 'backoffice', label: 'Backoffice', icon: 'fas fa-building' },
    { id: 'alerts', label: 'Alertes', icon: 'fas fa-bell' },
    { id: 'analytics', label: 'Analytics', icon: 'fas fa-chart-line' },
    { id: 'settings', label: 'Paramètres', icon: 'fas fa-cog' },
  ];

  return (
    <div className="w-64 bg-dark-surface flex-shrink-0 border-r border-gray-700">
      {/* Logo and Title */}
      <div className="flex items-center justify-center h-16 border-b border-gray-700 bg-dark-surface-2">
        <i className="fas fa-plane text-primary-blue text-2xl mr-3"></i>
        <h1 className="text-xl font-bold text-white">Airport AI Monitor</h1>
      </div>
      
      {/* Navigation Menu */}
      <nav className="mt-6">
        <div className="px-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={cn(
                "w-full flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                activeSection === item.id
                  ? "bg-primary-blue text-white"
                  : "text-gray-300 hover:bg-dark-surface-2 hover:text-white"
              )}
              data-testid={`nav-${item.id}`}
            >
              <i className={`${item.icon} w-5 h-5 mr-3`}></i>
              {item.label}
            </button>
          ))}
        </div>
      </nav>
      
      {/* System Status */}
      <div className="absolute bottom-0 w-64 p-4 border-t border-gray-700">
        <div className="flex items-center text-sm text-gray-400">
          <div className="w-3 h-3 bg-status-up rounded-full mr-2 animate-pulse"></div>
          <span data-testid="system-status">{systemStatus}</span>
        </div>
        <div className="text-xs text-gray-500 mt-1" data-testid="last-update">
          Dernière mise à jour: {lastUpdate}
        </div>
      </div>
    </div>
  );
}
