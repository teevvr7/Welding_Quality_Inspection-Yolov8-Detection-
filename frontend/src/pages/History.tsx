import React, { useState, useEffect } from 'react';
import {
  History as HistoryIcon,
  Search,
  Trash2,
  Download,
  Eye,
  X,
  Filter,
  RefreshCw,
  FileJson,
  Clock,
} from 'lucide-react';
import { api } from '../services/api';
import { InspectionHistoryItem, InspectionResponse } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

export const History: React.FC = () => {
  const [items, setItems] = useState<InspectionHistoryItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedInspection, setSelectedInspection] = useState<InspectionResponse | null>(null);
  const [modalLoading, setModalLoading] = useState<boolean>(false);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.getHistory(statusFilter, searchQuery, 1, 50);
      setItems(res.items);
      setTotalCount(res.filtered_count);
    } catch (err) {
      console.error('Failed to load history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchHistory();
  };

  const handleOpenDetail = async (id: string) => {
    try {
      setModalLoading(true);
      const record = await api.getInspectionById(id);
      setSelectedInspection(record);
    } catch (err) {
      console.error('Failed to fetch inspection details', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Clear all inspection records in the current session?')) return;
    try {
      await api.clearHistory();
      fetchHistory();
    } catch (err) {
      console.error('Failed to clear history', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-industrial-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-industrial-100 flex items-center gap-2">
            <span>Inspection Log & Records</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-industrial-800 text-industrial-400 border border-industrial-700 font-normal">
              SESSION LOG
            </span>
          </h1>
          <p className="text-xs text-industrial-400 mt-1">
            Audit trail of static image analysis runs conducted in the current operational session.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchHistory}
            className="p-1.5 rounded bg-industrial-850 hover:bg-industrial-800 border border-industrial-700 text-industrial-300 transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {items.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-industrial-850 hover:bg-rose-950 text-industrial-400 hover:text-rose-400 border border-industrial-700 hover:border-rose-800 text-xs font-mono transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-industrial-900 border border-industrial-800 rounded p-3 text-xs font-mono">
        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-industrial-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </span>
          {['ALL', 'GOOD', 'DEFECT', 'NO_DETECTION'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded transition-colors ${
                statusFilter === s
                  ? 'bg-industrial-800 text-industrial-100 border border-industrial-700 font-bold'
                  : 'text-industrial-400 hover:text-industrial-200 bg-industrial-950 border border-industrial-850'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-industrial-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search filename or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1 bg-industrial-950 border border-industrial-800 rounded text-xs font-mono text-industrial-200 focus:outline-none focus:border-industrial-600"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1 bg-industrial-800 hover:bg-industrial-750 border border-industrial-700 rounded text-industrial-200"
          >
            Find
          </button>
        </form>
      </div>

      {/* History Items Table */}
      <div className="bg-industrial-900 border border-industrial-800 rounded overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs font-mono text-industrial-500 flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <span>Loading inspection records...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-xs font-mono text-industrial-500 flex flex-col items-center gap-2">
            <HistoryIcon className="w-8 h-8 text-industrial-700" />
            <span>No inspection records match current filter criteria.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono text-left">
              <thead className="bg-industrial-950 text-industrial-400 border-b border-industrial-800">
                <tr>
                  <th className="p-3">Preview</th>
                  <th className="p-3">Inspection ID</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Confidence</th>
                  <th className="p-3">Detections</th>
                  <th className="p-3">Latency</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-industrial-800/60 text-industrial-300">
                {items.map((item) => (
                  <tr key={item.inspection_id} className="hover:bg-industrial-850/50">
                    <td className="p-3">
                      {item.thumbnail_base64 ? (
                        <img
                          src={`data:image/jpeg;base64,${item.thumbnail_base64}`}
                          alt="Thumbnail"
                          className="w-12 h-9 object-cover rounded border border-industrial-800 bg-black"
                        />
                      ) : (
                        <div className="w-12 h-9 rounded bg-industrial-950 border border-industrial-800 flex items-center justify-center text-[9px] text-industrial-600">
                          RAW
                        </div>
                      )}
                    </td>
                    <td className="p-3 font-bold text-industrial-200">
                      <div>#{item.inspection_id.slice(0, 8)}</div>
                      {item.filename && (
                        <div className="text-[10px] text-industrial-500 font-normal truncate max-w-[160px]">
                          {item.filename}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <StatusBadge status={item.overall_status} size="sm" />
                    </td>
                    <td className="p-3 font-bold text-emerald-400">
                      {(item.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="p-3 text-industrial-400">
                      {item.total_detections} (
                      <span className="text-rose-400 font-medium">{item.defect_count}D</span> /{' '}
                      <span className="text-emerald-400 font-medium">{item.good_count}G</span>)
                    </td>
                    <td className="p-3 text-industrial-300">{item.inference_time_ms.toFixed(1)} ms</td>
                    <td className="p-3 text-industrial-500 text-[11px]">
                      {new Date(item.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleOpenDetail(item.inspection_id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-industrial-800 hover:bg-industrial-750 border border-industrial-700 text-industrial-200 text-xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspection Detail Modal */}
      {selectedInspection && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-industrial-900 border border-industrial-700 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-industrial-800 pb-3">
              <div className="flex items-center gap-3">
                <StatusBadge status={selectedInspection.prediction.overall_status} size="md" />
                <h3 className="text-sm font-mono font-bold text-industrial-100">
                  Inspection Record #{selectedInspection.inspection_id.slice(0, 8)}
                </h3>
              </div>
              <button
                onClick={() => setSelectedInspection(null)}
                className="p-1 rounded bg-industrial-800 hover:bg-industrial-750 text-industrial-400 hover:text-industrial-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Image Preview */}
              <div className="aspect-video bg-black rounded border border-industrial-800 flex items-center justify-center overflow-hidden">
                {selectedInspection.annotated_image_base64 ? (
                  <img
                    src={`data:image/jpeg;base64,${selectedInspection.annotated_image_base64}`}
                    alt="Annotated inspection"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-mono text-industrial-600">No visual available</span>
                )}
              </div>

              {/* Data Breakdown */}
              <div className="space-y-3 font-mono text-xs text-industrial-300">
                <div className="bg-industrial-950 p-3 rounded border border-industrial-800 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Summary:</span>
                    <span className="text-industrial-200 font-bold">
                      {selectedInspection.prediction.summary}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Confidence:</span>
                    <span className="text-emerald-400 font-bold">
                      {(selectedInspection.prediction.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Latency:</span>
                    <span className="text-industrial-200">
                      {selectedInspection.inference_time_ms} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Detections:</span>
                    <span className="text-industrial-200">
                      {selectedInspection.prediction.total_detections} regions
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-industrial-500">Dimensions:</span>
                    <span className="text-industrial-200">
                      {selectedInspection.image_dimensions.width} x{' '}
                      {selectedInspection.image_dimensions.height} px
                    </span>
                  </div>
                </div>

                {/* Detections List */}
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {selectedInspection.prediction.detections.map((d, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2 rounded bg-industrial-950 border border-industrial-800"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-industrial-500 font-bold">#{i + 1}</span>
                        <StatusBadge status={d.class_name} size="sm" />
                      </div>
                      <span className="text-emerald-400 font-bold">
                        {(d.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
