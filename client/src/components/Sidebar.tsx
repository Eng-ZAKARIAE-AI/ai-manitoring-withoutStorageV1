import { useWebSocket } from "@/hooks/useWebSocket";
import { useLocation } from "wouter";

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  systemStatus: string;
  lastUpdate: string;
}

export function Sidebar({ activeSection, onSectionChange, systemStatus, lastUpdate }: SidebarProps) {
  const { isConnected } = useWebSocket();
  const [, setLocation] = useLocation();
  
  const handleNavigation = (section: string) => {
    onSectionChange(section);
    
    // Navigate to appropriate route
    switch (section) {
      case 'overview':
        setLocation('/');
        break;
      case 'equipment':
        setLocation('/equipment');
        break;
      case 'alerts':
        setLocation('/alerts');
        break;
      case 'ai':
        setLocation('/ai');
        break;
      default:
        setLocation('/');
    }
  };
  
  return (
    <div className="w-64 bg-dark-surface-1 border-r border-gray-700 flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-2xl font-bold text-white">AeroGuard</h1>
        <p className="text-gray-400 text-sm">Surveillance IA</p>
      </div>

      {/* Connection Status */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2 mb-2">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
          <span className={`text-sm font-medium ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
            {isConnected ? 'Connecté' : 'Déconnecté'}
          </span>
        </div>
        <p className="text-gray-400 text-xs">{systemStatus}</p>
        <p className="text-gray-500 text-xs">Dernière mise à jour: {lastUpdate}</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          <li>
            <button
              onClick={() => handleNavigation('overview')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                activeSection === 'overview'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <i className="fas fa-tachometer-alt mr-3"></i>
              Vue d'ensemble
            </button>
          </li>
          <li>
            <button
              onClick={() => handleNavigation('equipment')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                activeSection === 'equipment'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <i className="fas fa-server mr-3"></i>
              Équipements
            </button>
          </li>
          <li>
            <button
              onClick={() => handleNavigation('alerts')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                activeSection === 'alerts'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <i className="fas fa-exclamation-triangle mr-3"></i>
              Alertes
            </button>
          </li>
          <li>
            <button
              onClick={() => handleNavigation('ai')}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                activeSection === 'ai'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <i className="fas fa-brain mr-3"></i>
              Analyse IA
            </button>
          </li>
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700">
        <div className="text-center">
          <p className="text-gray-400 text-xs">Version 1.0.0</p>
          <p className="text-gray-500 text-xs">© 2024 AeroGuard</p>
        </div>
      </div>
    </div>
  );
}
