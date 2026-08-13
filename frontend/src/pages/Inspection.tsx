import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  ScanEye,
  Trash2,
  Download,
  FileJson,
  Sliders,
  AlertTriangle,
  Info,
  Sparkles,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { InspectionResponse } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';

export const Inspection: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confThreshold, setConfThreshold] = useState<number>(0.5);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<InspectionResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeViewMode, setActiveViewMode] = useState<'annotated' | 'original'>('annotated');
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [testSamples, setTestSamples] = useState<Array<{ filename: string; category: string; label: string }>>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load preloaded samples from backend
    api.getTestSamples()
      .then((res) => {
        if (res?.samples) setTestSamples(res.samples);
      })
      .catch((err) => console.log('Samples loaded from local repository'));
  }, []);

  const handleFileSelect = (file: File) => {
    if (!file) return;
    setErrorMsg(null);
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setResult(null);
    setActiveViewMode('annotated');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInspect = async () => {
    if (!selectedFile) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await api.inspectImage(selectedFile, confThreshold);
      setResult(res);
    } catch (err: any) {
      if (err instanceof ApiError) {
        setErrorMsg(`[${err.code}] ${err.message}`);
      } else {
        setErrorMsg(err.message || 'Inspection failed. Check backend service connectivity.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSampleClick = async (filename: string) => {
    try {
      setLoading(true);
      setErrorMsg(null);
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      const res = await api.inspectSample(filename, confThreshold);
      setResult(res);
      setActiveViewMode('annotated');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to inspect sample');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setResult(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadAnnotatedImage = () => {
    if (!result?.annotated_image_base64) return;
    const a = document.createElement('a');
    a.href = `data:image/jpeg;base64,${result.annotated_image_base64}`;
    a.download = `weld_inspection_${result.inspection_id.slice(0, 8)}.jpg`;
    a.click();
  };

  const downloadJsonResult = () => {
    if (!result) return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(result, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `inspection_result_${result.inspection_id.slice(0, 8)}.json`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-industrial-800 pb-4">
        <h1 className="text-xl font-bold text-industrial-100 flex items-center gap-2">
          <span>Weld Quality Inspection</span>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-industrial-800 text-industrial-400 border border-industrial-700 font-normal">
            STATIC IMAGE ANALYSIS
          </span>
        </h1>
        <p className="text-xs text-industrial-400 mt-1">
          Upload radiographic or visual weld inspection imagery for automated defect localization and ISO compliance check.
        </p>
      </div>

      {/* Quick Test Samples Bar */}
      {testSamples.length > 0 && (
        <div className="bg-industrial-900 border border-industrial-800 rounded p-3 text-xs font-mono">
          <div className="flex items-center gap-2 mb-2 text-industrial-300 font-semibold uppercase text-[11px]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>1-Click Test Samples from Dataset:</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {testSamples.slice(0, 8).map((sample, idx) => (
              <button
                key={idx}
                disabled={loading}
                onClick={() => handleSampleClick(sample.filename)}
                className={`px-2.5 py-1 rounded border text-[11px] font-mono transition-colors flex items-center gap-1.5 ${
                  sample.category === 'DEFECT'
                    ? 'bg-rose-950/60 hover:bg-rose-900/80 border-rose-800/80 text-rose-300'
                    : 'bg-emerald-950/60 hover:bg-emerald-900/80 border-emerald-800/80 text-emerald-300'
                }`}
              >
                <span className="font-bold">#{idx + 1}</span>
                <span>{sample.category === 'DEFECT' ? 'Defective Sample' : 'Good Sample'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Upload & Controls on Left, Inspection View & Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Upload & Parameters (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Upload Card */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-industrial-300 mb-3 flex items-center justify-between">
              <span>Image Upload</span>
              <span className="text-[10px] text-industrial-500 font-normal">JPEG / PNG / WebP</span>
            </h3>

            {/* Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[160px] ${
                dragOver
                  ? 'border-emerald-500 bg-emerald-950/20'
                  : selectedFile
                  ? 'border-industrial-700 bg-industrial-950/60'
                  : 'border-industrial-800 hover:border-industrial-700 bg-industrial-950/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/bmp"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                }}
              />
              <Upload className="w-8 h-8 text-industrial-500 mb-2" />
              <p className="text-xs font-medium text-industrial-200">
                {selectedFile ? selectedFile.name : 'Click to browse or drag image here'}
              </p>
              <p className="text-[11px] text-industrial-500 mt-1">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                  : 'Max file size: 15 MB'}
              </p>
            </div>

            {/* Controls & Threshold */}
            <div className="mt-4 pt-4 border-t border-industrial-800 space-y-4">
              <div>
                <div className="flex justify-between items-center text-xs font-mono text-industrial-300 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-industrial-400" />
                    <span>Confidence Threshold</span>
                  </span>
                  <span className="font-bold text-emerald-400">
                    {(confThreshold * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="0.90"
                  step="0.05"
                  value={confThreshold}
                  onChange={(e) => setConfThreshold(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-industrial-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-[10px] font-mono text-industrial-600 mt-1">
                  <span>10% (Permissive)</span>
                  <span>50% (Standard)</span>
                  <span>90% (Strict)</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  disabled={!selectedFile || loading}
                  onClick={handleInspect}
                  className="flex-1 py-2 px-3 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium text-xs flex items-center justify-center gap-2 shadow transition-colors"
                >
                  <ScanEye className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  <span>{loading ? 'Analyzing Weld...' : 'Inspect Image'}</span>
                </button>
                {selectedFile && (
                  <button
                    onClick={handleClear}
                    disabled={loading}
                    className="p-2 rounded bg-industrial-800 hover:bg-industrial-750 text-industrial-400 hover:text-rose-400 border border-industrial-700 transition-colors"
                    title="Clear selected image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Model Mapping Reference */}
          <div className="bg-industrial-950 border border-industrial-800 rounded p-3.5 text-xs font-mono space-y-2">
            <span className="text-industrial-400 font-semibold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-industrial-500" />
              <span>Classification Matrix</span>
            </span>
            <div className="space-y-1 text-[11px]">
              <div className="flex items-center justify-between p-1.5 rounded bg-industrial-900 border border-industrial-800">
                <span className="text-rose-400 font-bold">Class 0: DEFECT</span>
                <span className="text-industrial-500">Crack, Porosity, Lack of Fusion</span>
              </div>
              <div className="flex items-center justify-between p-1.5 rounded bg-industrial-900 border border-industrial-800">
                <span className="text-emerald-400 font-bold">Class 1: GOOD</span>
                <span className="text-industrial-500">Solid Profile, Uniform Bead</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Visualizer & Results (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Visual Display Container */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-industrial-300">
                  Inspection Canvas
                </h3>
                {result && (
                  <span className="text-[10px] font-mono text-industrial-500">
                    ID: {result.inspection_id.slice(0, 8)}
                  </span>
                )}
              </div>

              {result?.annotated_image_base64 && (
                <div className="flex items-center gap-1 bg-industrial-950 p-0.5 rounded border border-industrial-800 text-xs font-mono">
                  <button
                    onClick={() => setActiveViewMode('annotated')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                      activeViewMode === 'annotated'
                        ? 'bg-industrial-800 text-industrial-100'
                        : 'text-industrial-400 hover:text-industrial-200'
                    }`}
                  >
                    YOLO Detections
                  </button>
                  {previewUrl && (
                    <button
                      onClick={() => setActiveViewMode('original')}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                        activeViewMode === 'original'
                          ? 'bg-industrial-800 text-industrial-100'
                          : 'text-industrial-400 hover:text-industrial-200'
                      }`}
                    >
                      Raw Image
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Error Banner if any */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs font-mono flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <strong>Inspection Error:</strong> {errorMsg}
                </div>
              </div>
            )}

            {/* Image Canvas */}
            <div className="relative w-full aspect-video max-h-[500px] bg-industrial-950 rounded border border-industrial-800/80 flex items-center justify-center overflow-hidden crosshair-grid">
              {loading ? (
                <div className="flex flex-col items-center gap-3 text-industrial-400 font-mono text-xs">
                  <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                  <span>Running YOLOv8 inference pipeline...</span>
                </div>
              ) : result && activeViewMode === 'annotated' && result.annotated_image_base64 ? (
                <img
                  src={`data:image/jpeg;base64,${result.annotated_image_base64}`}
                  alt="Annotated Inspection Result"
                  className="w-full h-full object-contain"
                />
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Raw Weld Sample"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-xs font-mono text-industrial-600 flex flex-col items-center gap-2 p-6">
                  <ScanEye className="w-8 h-8 text-industrial-700" />
                  <span>No image selected for inspection</span>
                  <span className="text-[11px] text-industrial-500">
                    Upload an image on the left or click any 1-Click Test Sample above.
                  </span>
                </div>
              )}
            </div>

            {/* Result Header Bar */}
            {result && (
              <div className="mt-4 p-4 rounded bg-industrial-950 border border-industrial-800">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={result.prediction.overall_status} size="lg" />
                    <div>
                      <div className="text-xs font-mono font-bold text-industrial-200">
                        {result.prediction.summary}
                      </div>
                      <div className="text-[11px] font-mono text-industrial-500 mt-0.5">
                        Timestamp: {new Date(result.timestamp).toLocaleTimeString()} UTC
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono">
                    <div className="text-right">
                      <div className="text-industrial-500 text-[10px]">CERTAINTY</div>
                      <div className="text-emerald-400 font-bold">
                        {(result.prediction.confidence * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-industrial-500 text-[10px]">INFERENCE</div>
                      <div className="text-industrial-200 font-bold">
                        {result.inference_time_ms.toFixed(1)} ms
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-industrial-500 text-[10px]">REGIONS</div>
                      <div className="text-industrial-200 font-bold">
                        {result.prediction.total_detections}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Export Options */}
                <div className="mt-3 pt-3 border-t border-industrial-850 flex items-center justify-end gap-2">
                  <button
                    onClick={downloadAnnotatedImage}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-industrial-850 hover:bg-industrial-800 text-industrial-300 text-xs font-mono border border-industrial-700 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Image</span>
                  </button>
                  <button
                    onClick={downloadJsonResult}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-industrial-850 hover:bg-industrial-800 text-industrial-300 text-xs font-mono border border-industrial-700 transition-colors"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Detections Detail Table */}
          {result && result.prediction.detections.length > 0 && (
            <div className="bg-industrial-900 border border-industrial-800 rounded p-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-industrial-300 mb-3">
                Detected Regions Breakdown ({result.prediction.detections.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left">
                  <thead className="bg-industrial-950 text-industrial-400 border-b border-industrial-800">
                    <tr>
                      <th className="p-2">#</th>
                      <th className="p-2">Classification</th>
                      <th className="p-2">Confidence</th>
                      <th className="p-2">Bounding Box [X1, Y1, X2, Y2]</th>
                      <th className="p-2">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-industrial-800/60 text-industrial-300">
                    {result.prediction.detections.map((det, idx) => {
                      const isDefect = det.class_name === 'DEFECT' || det.class_id === 0;
                      return (
                        <tr key={idx} className="hover:bg-industrial-850/50">
                          <td className="p-2 font-bold text-industrial-500">#{idx + 1}</td>
                          <td className="p-2">
                            <StatusBadge status={det.class_name} size="sm" />
                          </td>
                          <td className="p-2 font-bold text-industrial-100">
                            {(det.confidence * 100).toFixed(1)}%
                          </td>
                          <td className="p-2 text-industrial-400">
                            [{det.bbox.x1.toFixed(0)}, {det.bbox.y1.toFixed(0)},{' '}
                            {det.bbox.x2.toFixed(0)}, {det.bbox.y2.toFixed(0)}]
                          </td>
                          <td className="p-2 text-industrial-500 text-[11px]">
                            {det.description || (isDefect ? 'Discontinuity defect' : 'Acceptable weld bead')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
