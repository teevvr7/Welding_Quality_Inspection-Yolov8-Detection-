import React, { useState, useEffect } from 'react';
import { ShieldCheck, Cpu, HardDrive, Circle, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { HealthResponse } from '../../types';

export const Navbar: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toTimeString().split(' ')[0] + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const data = await api.getHealth();
        setHealth(data);
      } catch {
        setHealth({
          status: 'offline',
          model_loaded: false,
          timestamp: new Date().toISOString(),
          uptime_seconds: 0,
          version: '1.0.0',
        });
      }
    };
    checkHealth();
    const healthInterval = setInterval(checkHealth, 10000);
    return () => clearInterval(healthInterval);
  }, []);

  const isOnline = health?.status === 'healthy' && health?.model_loaded;

  return (
    <header className="h-14 bg-industrial-900 border-b border-industrial-800 px-4 md:px-6 flex items-center justify-between select-none z-30 sticky top-0">
      {/* Brand & System Station */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-industrial-800 border border-industrial-700 flex items-center justify-center text-industrial-200">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-sm text-industrial-100 tracking-wide">
              WELD-QC
            </span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-industrial-800 text-industrial-400 border border-industrial-700">
              STATION-01
            </span>
          </div>
          <p className="text-[11px] text-industrial-500 hidden sm:block">
            Automated Industrial Defect Inspection System
          </p>
        </div>
      </div>

      {/* Center Model Pill */}
      <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded bg-industrial-950 border border-industrial-800 text-xs font-mono text-industrial-400">
        <Cpu className="w-3.5 h-3.5 text-industrial-400" />
        <span>YOLOv8 Detect</span>
        <span className="text-industrial-600">|</span>
        <span className="text-industrial-300">640px</span>
        <span className="text-industrial-600">|</span>
        <span className="text-emerald-400 font-semibold">0: DEFECT / 1: GOOD</span>
      </div>

      {/* Right Telemetry & Status */}
      <div className="flex items-center gap-4 text-xs font-mono">
        <div className="hidden md:flex items-center gap-1.5 text-industrial-400">
          <Clock className="w-3.5 h-3.5 text-industrial-500" />
          <span>{timeStr}</span>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-industrial-950/70 border border-industrial-800">
          <span className="relative flex h-2 w-2">
            {isOnline && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isOnline ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            ></span>
          </span>
          <span
            className={`font-semibold tracking-wider ${
              isOnline ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isOnline ? 'SYSTEM ONLINE' : 'INSPECTOR OFFLINE'}
          </span>
        </div>
      </div>
    </header>
  );
};
