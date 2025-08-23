interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: string;
  iconColor: string;
  trend?: {
    value: string;
    isPositive: boolean;
    icon: string;
  };
}

export function StatsCard({ title, value, subtitle, icon, iconColor, trend }: StatsCardProps) {
  return (
    <div className="bg-dark-surface rounded-xl p-6 border border-gray-700" data-testid={`stats-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm font-medium">{title}</p>
          <p className="text-2xl font-bold text-white mt-1" data-testid={`stats-value-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            {value}
          </p>
          {trend && (
            <p className={`text-sm mt-2 flex items-center ${trend.isPositive ? 'text-green-400' : 'text-red-400'}`}>
              <i className={`${trend.icon} text-xs mr-1`}></i>
              {trend.value}
            </p>
          )}
          {!trend && (
            <p className="text-gray-400 text-sm mt-2">{subtitle}</p>
          )}
        </div>
        <div className={`w-12 h-12 ${iconColor} rounded-lg flex items-center justify-center`}>
          <i className={`${icon} text-xl`}></i>
        </div>
      </div>
    </div>
  );
}
