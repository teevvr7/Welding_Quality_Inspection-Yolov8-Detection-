import React from 'react';
import {
  LayoutDashboard,
  ScanEye,
  Camera,
  History as HistoryIcon,
  Server,
  FileText,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'inspection' | 'live' | 'history' | 'system';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: string }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'inspection',
      label: 'Image Inspection',
      icon: <ScanEye className="w-4 h-4" />,
    },
    {
      id: 'live',
      label: 'Live Inspection',
      icon: <Camera className="w-4 h-4" />,
      badge: 'LIVE',
    },
    {
      id: 'history',
      label: 'Inspection History',
      icon: <HistoryIcon className="w-4 h-4" />,
    },
    {
      id: 'system',
      label: 'System & Model',
      icon: <Server className="w-4 h-4" />,
    },
  ];

  return (
    <aside className="w-full md:w-56 bg-industrial-900 border-r border-industrial-800 flex flex-col justify-between p-3 select-none">
      <nav className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-mono uppercase text-industrial-500 font-semibold tracking-wider">
          Operations
        </div>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs font-medium transition-all ${
                isActive
                  ? 'bg-industrial-800 text-industrial-100 border border-industrial-700 shadow-sm'
                  : 'text-industrial-400 hover:text-industrial-200 hover:bg-industrial-850'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className={isActive ? 'text-emerald-400' : 'text-industrial-500'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded bg-rose-950 text-rose-400 border border-rose-800/60 animate-pulse">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Industrial Unit Metadata */}
      <div className="mt-6 pt-4 border-t border-industrial-800 px-3 text-[11px] font-mono text-industrial-500 space-y-1">
        <div className="flex justify-between">
          <span>PIPELINE</span>
          <span className="text-industrial-300">YOLOv8-N</span>
        </div>
        <div className="flex justify-between">
          <span>LATENCY TARGET</span>
          <span className="text-industrial-300">&lt; 200 ms</span>
        </div>
        <div className="flex justify-between">
          <span>QC STANDARD</span>
          <span className="text-emerald-400 font-medium">ISO 5817-B</span>
        </div>
      </div>
    </aside>
  );
};
