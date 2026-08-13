import React, { useState, useEffect } from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Gauge,
  Percent,
  ScanEye,
  Camera,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { api } from '../services/api';
import { SessionStats } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';
import { NavTab } from '../components/layout/Sidebar';

interface DashboardProps {
  onNavigate: (tab: NavTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.getMetricsSummary();
      if (res && res.metrics) {
        setStats(res.metrics);
      }
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const total = stats?.total_inspections || 0;
  const good = stats?.good_count || 0;
  const defect = stats?.defect_count || 0;
  const defectRate = stats?.defect_rate_percent || 0;
  const goodRate = stats?.good_rate_percent || 0;
  const avgLatency = stats?.avg_inference_latency_ms || 0;
  const avgConf = stats?.avg_confidence_percent || 0;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-industrial-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-industrial-100 flex items-center gap-2">
            <span>Quality Inspection Overview</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-industrial-800 text-industrial-400 border border-industrial-700 font-normal">
              LIVE TELEMETRY
            </span>
          </h1>
          <p className="text-xs text-industrial-400 mt-1">
            Real-time inference metrics and weld defect analytics across active workstation sessions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-industrial-500 hidden sm:inline">
            Updated: {lastRefreshed.toLocaleTimeString()}
          </span>
          <button
            onClick={fetchStats}
            className="p-1.5 rounded bg-industrial-850 hover:bg-industrial-800 border border-industrial-700 text-industrial-300 transition-colors"
            title="Refresh statistics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => onNavigate('inspection')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow transition-colors"
          >
            <ScanEye className="w-4 h-4" />
            <span>New Inspection</span>
          </button>
          <button
            onClick={() => onNavigate('live')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-industrial-800 hover:bg-industrial-750 text-industrial-200 border border-industrial-700 font-medium text-xs transition-colors"
          >
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>Live Camera</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Inspections */}
        <div className="bg-industrial-900 border border-industrial-800 rounded p-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-industrial-400">
            <span className="text-xs font-mono uppercase tracking-wider font-semibold">
              Total Inspected
            </span>
            <Activity className="w-4 h-4 text-industrial-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-industrial-100">{total}</span>
            <span className="text-xs font-mono text-industrial-500">samples</span>
          </div>
          <div className="mt-3 text-[11px] font-mono text-industrial-500 flex items-center justify-between">
            <span>Pass Rate:</span>
            <span className="text-emerald-400 font-medium">{goodRate.toFixed(1)}%</span>
          </div>
        </div>

        {/* Defect Rate */}
        <div className="bg-industrial-900 border border-industrial-800 rounded p-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-industrial-400">
            <span className="text-xs font-mono uppercase tracking-wider font-semibold">
              Defect Rate
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-rose-400">
              {defectRate.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-industrial-500">
              ({defect} defect{defect === 1 ? '' : 's'})
            </span>
          </div>
          <div className="mt-3 text-[11px] font-mono text-industrial-500 flex items-center justify-between">
            <span>QC Rejection Threshold:</span>
            <span className="text-industrial-300">Any Defect</span>
          </div>
        </div>

        {/* Average Latency */}
        <div className="bg-industrial-900 border border-industrial-800 rounded p-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-industrial-400">
            <span className="text-xs font-mono uppercase tracking-wider font-semibold">
              Avg Latency
            </span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-industrial-100">
              {avgLatency > 0 ? avgLatency.toFixed(1) : '--'}
            </span>
            <span className="text-xs font-mono text-industrial-500">ms</span>
          </div>
          <div className="mt-3 text-[11px] font-mono text-industrial-500 flex items-center justify-between">
            <span>Benchmark Target:</span>
            <span className="text-emerald-400 font-medium">&lt; 200 ms</span>
          </div>
        </div>

        {/* Average Confidence */}
        <div className="bg-industrial-900 border border-industrial-800 rounded p-4 relative overflow-hidden">
          <div className="flex items-center justify-between text-industrial-400">
            <span className="text-xs font-mono uppercase tracking-wider font-semibold">
              Avg Model Confidence
            </span>
            <Gauge className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-mono font-bold text-emerald-400">
              {avgConf > 0 ? avgConf.toFixed(1) : '--'}%
            </span>
            <span className="text-xs font-mono text-industrial-500">certainty</span>
          </div>
          <div className="mt-3 text-[11px] font-mono text-industrial-500 flex items-center justify-between">
            <span>Min Cutoff:</span>
            <span className="text-industrial-300">50.0%</span>
          </div>
        </div>
      </div>

      {/* Main Analytical Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Quality Breakdown and Confidence Distribution */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quality Distribution Bar */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-industrial-100 font-mono uppercase tracking-wider">
                  Quality Ratio Breakdown
                </h3>
                <p className="text-xs text-industrial-500 mt-0.5">
                  Proportion of validated good welds vs flagged defects in active session.
                </p>
              </div>
              <span className="text-xs font-mono text-industrial-400 bg-industrial-950 px-2 py-1 rounded border border-industrial-800">
                {total} Total
              </span>
            </div>

            {total === 0 ? (
              <div className="py-8 text-center text-xs font-mono text-industrial-500 border border-dashed border-industrial-800 rounded">
                No inspection session data recorded yet. Upload an image or start camera inspection.
              </div>
            ) : (
              <div className="space-y-3">
                {/* Horizontal segmented bar */}
                <div className="h-6 w-full bg-industrial-950 rounded flex overflow-hidden border border-industrial-800">
                  <div
                    style={{ width: `${goodRate}%` }}
                    className="bg-emerald-600 hover:bg-emerald-500 transition-all flex items-center justify-center text-[10px] font-mono font-bold text-white"
                    title={`Good: ${good} (${goodRate.toFixed(1)}%)`}
                  >
                    {goodRate > 15 ? `${goodRate.toFixed(0)}%` : ''}
                  </div>
                  <div
                    style={{ width: `${defectRate}%` }}
                    className="bg-rose-600 hover:bg-rose-500 transition-all flex items-center justify-center text-[10px] font-mono font-bold text-white"
                    title={`Defect: ${defect} (${defectRate.toFixed(1)}%)`}
                  >
                    {defectRate > 15 ? `${defectRate.toFixed(0)}%` : ''}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-mono pt-1">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block"></span>
                    <span className="text-industrial-300">
                      GOOD WELDS: <strong className="text-emerald-400">{good}</strong> (
                      {goodRate.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-rose-500 inline-block"></span>
                    <span className="text-industrial-300">
                      DEFECTIVE: <strong className="text-rose-400">{defect}</strong> (
                      {defectRate.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confidence Distribution Buckets */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-industrial-100 font-mono uppercase tracking-wider">
                  Confidence Score Distribution
                </h3>
                <p className="text-xs text-industrial-500 mt-0.5">
                  Model prediction certainty ranges across detections.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-2">
              {stats?.confidence_buckets &&
                Object.entries(stats.confidence_buckets).map(([range, count]) => {
                  const maxCount = Math.max(1, ...Object.values(stats.confidence_buckets));
                  const heightPercent = Math.max(12, (count / maxCount) * 100);
                  return (
                    <div key={range} className="flex flex-col items-center">
                      <div className="h-28 w-full bg-industrial-950 rounded flex flex-col justify-end p-1.5 border border-industrial-800/80">
                        <div
                          style={{ height: `${count > 0 ? heightPercent : 4}%` }}
                          className={`w-full rounded transition-all flex items-center justify-center text-[10px] font-mono font-bold ${
                            count > 0 ? 'bg-emerald-500/80 text-white' : 'bg-industrial-800'
                          }`}
                        >
                          {count > 0 ? count : ''}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-industrial-400 mt-2 font-medium">
                        {range}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Right Col: Recent Telemetry Stream & Station Status */}
        <div className="space-y-6">
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5">
            <h3 className="text-sm font-bold text-industrial-100 font-mono uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Session Activity</span>
              <span className="text-[10px] text-industrial-500 font-normal">Last 15</span>
            </h3>
            <p className="text-xs text-industrial-500 mb-4">
              Real-time inspection stream and latency profile.
            </p>

            {stats?.latency_history && stats.latency_history.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {stats.latency_history.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded bg-industrial-950 border border-industrial-800/80 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-industrial-500">#{item.id}</span>
                      <StatusBadge status={item.status} size="sm" showIcon={false} />
                    </div>
                    <span className="text-industrial-400">{item.latency_ms.toFixed(1)} ms</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs font-mono text-industrial-500 border border-dashed border-industrial-800 rounded">
                No recent activity in this session.
              </div>
            )}
          </div>

          {/* Standards & Classification Note */}
          <div className="bg-industrial-950 border border-industrial-800 rounded p-4 text-xs font-mono text-industrial-400 space-y-2">
            <div className="text-industrial-200 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Inspection Policy Standard</span>
            </div>
            <p className="text-[11px] text-industrial-500 leading-relaxed">
              Automated classification policy: Any detected discontinuity, crack, or porosity (Class 0) immediately flags the weld as DEFECT for manual secondary audit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
