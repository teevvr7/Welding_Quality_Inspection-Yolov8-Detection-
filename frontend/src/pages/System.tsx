import React, { useState, useEffect } from 'react';
import {
  Server,
  Cpu,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  Activity,
  Layers,
  Zap,
  Sliders,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { SystemInfoResponse } from '../types';

export const System: React.FC = () => {
  const [info, setInfo] = useState<SystemInfoResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSystemInfo = async () => {
    try {
      setLoading(true);
      const res = await api.getSystemInfo();
      setInfo(res);
    } catch (err) {
      console.error('Failed to load system metadata', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemInfo();
  }, []);

  const classMapping = info?.class_mapping || { '0': 'DEFECT', '1': 'GOOD' };
  const classDescriptions = info?.class_descriptions || {
    '0': 'Defective weld (crack, porosity, slag inclusion, lack of penetration, burn-through)',
    '1': 'Good weld (uniform bead, solid penetration, acceptable profile)',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-industrial-800 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-industrial-100 flex items-center gap-2">
            <span>System & Model Architecture</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-industrial-800 text-industrial-400 border border-industrial-700 font-normal">
              CONFIGURATION
            </span>
          </h1>
          <p className="text-xs text-industrial-400 mt-1">
            YOLOv8 model parameters, hardware telemetry, and quality evaluation business rules.
          </p>
        </div>

        <button
          onClick={fetchSystemInfo}
          className="p-1.5 rounded bg-industrial-850 hover:bg-industrial-800 border border-industrial-700 text-industrial-300 transition-colors"
          title="Refresh system info"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && !info ? (
        <div className="py-16 text-center text-xs font-mono text-industrial-500 flex flex-col items-center gap-2">
          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <span>Loading system parameters...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-mono text-xs">
          {/* Model Specification Card */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-industrial-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-industrial-200 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                <span>YOLOv8 Model Specification</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px]">
                LOADED
              </span>
            </div>

            <div className="space-y-2.5 text-industrial-300">
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Model Name:</span>
                <span className="text-industrial-100 font-semibold">{info?.model_name || 'YOLOv8 Weld Defect Detector'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Task Type:</span>
                <span className="text-industrial-100 uppercase">{info?.model_task || 'detect'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Weights File:</span>
                <span className="text-industrial-100">{info?.model_path || 'best.pt'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Weight File Size:</span>
                <span className="text-industrial-100">{info?.model_file_size_mb || 5.96} MB</span>
              </div>
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Inference Device:</span>
                <span className="text-emerald-400 font-bold uppercase">{info?.device || 'cpu'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-industrial-850">
                <span className="text-industrial-500">Input Image Resolution:</span>
                <span className="text-industrial-100">{info?.image_size || 640} x {info?.image_size || 640} px</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-industrial-500">Default Confidence Cutoff:</span>
                <span className="text-emerald-400 font-bold">
                  {((info?.confidence_threshold || 0.5) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>

          {/* Centralized Class Mapping Card */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-industrial-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-industrial-200 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Verified Class Mapping</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-industrial-800 text-industrial-400 text-[10px]">
                CENTRALIZED
              </span>
            </div>

            <div className="space-y-3">
              {Object.entries(classMapping).map(([classId, label]) => {
                const isDefect = String(label).toUpperCase() === 'DEFECT';
                return (
                  <div
                    key={classId}
                    className={`p-3 rounded border ${
                      isDefect
                        ? 'bg-rose-950/40 border-rose-800/60'
                        : 'bg-emerald-950/40 border-emerald-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-bold ${isDefect ? 'text-rose-400' : 'text-emerald-400'}`}>
                        Class {classId} &rarr; {label}
                      </span>
                      <span className="text-[10px] text-industrial-500 uppercase">
                        {isDefect ? 'Fail Status' : 'Pass Status'}
                      </span>
                    </div>
                    <p className="text-[11px] text-industrial-400">
                      {classDescriptions[classId] || 'Configured quality class'}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="p-3 rounded bg-industrial-950 border border-industrial-800 text-[11px] text-industrial-400 space-y-1">
              <span className="text-industrial-200 font-bold">Business Evaluation Rule:</span>
              <p className="text-industrial-500">
                Rule: <code className="text-emerald-400">{info?.defect_business_rule || 'ANY_DEFECT'}</code>. In
                production line operations, if ANY weld discontinuity or defect is detected within a sample, the overall specimen is marked as DEFECT.
              </p>
            </div>
          </div>

          {/* Telemetry & Runtime Host */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-5 space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-industrial-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-industrial-200 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Runtime Environment & Performance</span>
              </span>
              <span className="text-xs text-industrial-400">
                Environment: {(info?.environment || 'production').toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-industrial-950 p-3 rounded border border-industrial-800">
                <span className="text-industrial-500 text-[10px] block">TOTAL INFERENCES</span>
                <span className="text-xl font-bold text-industrial-100">
                  {info?.system_metrics?.total_inferences_processed ?? 0}
                </span>
              </div>
              <div className="bg-industrial-950 p-3 rounded border border-industrial-800">
                <span className="text-industrial-500 text-[10px] block">AVG INFERENCE SPEED</span>
                <span className="text-xl font-bold text-emerald-400">
                  {info?.system_metrics?.avg_inference_latency_ms?.toFixed(1) || '0.0'} ms
                </span>
              </div>
              <div className="bg-industrial-950 p-3 rounded border border-industrial-800">
                <span className="text-industrial-500 text-[10px] block">TARGET BENCHMARK</span>
                <span className="text-xl font-bold text-industrial-100">
                  &lt; {info?.system_metrics?.target_benchmark_ms || 200} ms
                </span>
              </div>
              <div className="bg-industrial-950 p-3 rounded border border-industrial-800">
                <span className="text-industrial-500 text-[10px] block">PLATFORM / PYTHON</span>
                <span className="text-xs font-bold text-industrial-200 truncate block">
                  Python {info?.system_metrics?.python_version || '3.13'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
