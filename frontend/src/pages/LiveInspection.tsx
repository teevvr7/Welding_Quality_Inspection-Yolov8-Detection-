import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Play,
  Square,
  Pause,
  Maximize2,
  CameraOff,
  AlertTriangle,
  Zap,
  Gauge,
  Activity,
  Sliders,
  ShieldAlert,
} from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Detection, LiveFrameResult } from '../types';

export const LiveInspection: React.FC = () => {
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [targetFps, setTargetFps] = useState<number>(10);
  const [confThreshold, setConfThreshold] = useState<number>(0.45);
  const [currentResult, setCurrentResult] = useState<LiveFrameResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [streamFps, setStreamFps] = useState<number>(0);
  const [latencyHistory, setLatencyHistory] = useState<number[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastFpsCalcRef = useRef<number>(Date.now());

  // Initialize WebSocket connection
  const connectWebSocket = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/ws/inspection`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setWsConnected(true);
      setErrorMsg(null);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.success) {
          setCurrentResult(data);
          if (data.inference_time_ms) {
            setLatencyHistory((prev) => [...prev.slice(-19), data.inference_time_ms]);
          }
        }
      } catch (err) {
        console.error('Failed to parse WS message', err);
      }
    };

    ws.onerror = () => {
      setErrorMsg('WebSocket inspection stream connection error.');
      setWsConnected(false);
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    wsRef.current = ws;
  }, []);

  // Start Camera Stream
  const startCamera = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'environment',
        },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      setIsStreaming(true);
      setIsPaused(false);
      connectWebSocket();
    } catch (err: any) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMsg('Camera permission denied. Please allow camera access in browser settings.');
      } else {
        setErrorMsg(`Unable to access camera: ${err.message}`);
      }
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }

    setIsStreaming(false);
    setIsPaused(false);
    setCurrentResult(null);
    setStreamFps(0);
  };

  // Frame Capture & WebSocket Sender Loop
  useEffect(() => {
    if (!isStreaming || isPaused) return;

    let isSubmitting = false;

    const frameLoop = () => {
      const now = performance.now();
      const interval = 1000 / targetFps;

      if (
        now - lastFrameTimeRef.current >= interval &&
        videoRef.current &&
        videoRef.current.readyState === 4 &&
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        !isSubmitting
      ) {
        lastFrameTimeRef.current = now;
        isSubmitting = true;

        const video = videoRef.current;
        const width = video.videoWidth || 640;
        const height = video.videoHeight || 480;

        if (!captureCanvasRef.current) {
          captureCanvasRef.current = document.createElement('canvas');
        }
        const capCanvas = captureCanvasRef.current;
        capCanvas.width = width;
        capCanvas.height = height;

        const ctx = capCanvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, width, height);
          const base64Data = capCanvas.toDataURL('image/jpeg', 0.7);

          wsRef.current.send(
            JSON.stringify({
              frame: base64Data,
              conf_threshold: confThreshold,
              timestamp: Date.now(),
            })
          );
        }

        frameCountRef.current += 1;
        const nowMs = Date.now();
        if (nowMs - lastFpsCalcRef.current >= 1000) {
          setStreamFps(frameCountRef.current);
          frameCountRef.current = 0;
          lastFpsCalcRef.current = nowMs;
        }

        isSubmitting = false;
      }

      animationFrameIdRef.current = requestAnimationFrame(frameLoop);
    };

    animationFrameIdRef.current = requestAnimationFrame(frameLoop);

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [isStreaming, isPaused, targetFps, confThreshold]);

  // Render Realtime Bounding Boxes on Overlay Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = video.clientWidth;
    canvas.height = video.clientHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!currentResult || !currentResult.detections || isPaused) return;

    const scaleX = canvas.width / (video.videoWidth || 640);
    const scaleY = canvas.height / (video.videoHeight || 480);

    currentResult.detections.forEach((det: Detection, idx: number) => {
      const isDefect = det.class_name === 'DEFECT' || det.class_id === 0;
      const strokeColor = isDefect ? '#ef4444' : '#22c55e';
      const bgColor = isDefect ? 'rgba(239, 68, 68, 0.9)' : 'rgba(34, 197, 94, 0.9)';

      const x = det.bbox.x1 * scaleX;
      const y = det.bbox.y1 * scaleY;
      const w = (det.bbox.x2 - det.bbox.x1) * scaleX;
      const h = (det.bbox.y2 - det.bbox.y1) * scaleY;

      // Draw bounding box
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      // Draw corner brackets
      const corner = Math.min(w, h) * 0.2;
      ctx.lineWidth = 4;
      // Top-Left
      ctx.beginPath();
      ctx.moveTo(x, y + corner);
      ctx.lineTo(x, y);
      ctx.lineTo(x + corner, y);
      ctx.stroke();

      // Top-Right
      ctx.beginPath();
      ctx.moveTo(x + w - corner, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + corner);
      ctx.stroke();

      // Bottom-Left
      ctx.beginPath();
      ctx.moveTo(x, y + h - corner);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + corner, y + h);
      ctx.stroke();

      // Bottom-Right
      ctx.beginPath();
      ctx.moveTo(x + w - corner, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y + h - corner);
      ctx.stroke();

      // Draw Tag Badge
      const label = `#${idx + 1} ${det.class_name} ${(det.confidence * 100).toFixed(0)}%`;
      ctx.font = 'bold 12px monospace';
      const textMetrics = ctx.measureText(label);
      const textW = textMetrics.width;

      const tagY = Math.max(16, y - 6);
      ctx.fillStyle = bgColor;
      ctx.fillRect(x, tagY - 14, textW + 10, 18);

      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x + 5, tagY);
    });
  }, [currentResult, isPaused]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const avgLatency =
    latencyHistory.length > 0
      ? (latencyHistory.reduce((a, b) => a + b, 0) / latencyHistory.length).toFixed(1)
      : '--';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-industrial-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-industrial-100 flex items-center gap-2">
            <span>Live Camera Inspection</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-950 text-rose-400 border border-rose-800/80 font-semibold animate-pulse">
              REAL-TIME STREAM
            </span>
          </h1>
          <p className="text-xs text-industrial-400 mt-1">
            Real-time optical weld inspection via continuous WebSocket streaming with hardware throttle.
          </p>
        </div>

        {/* Live Stream Controls */}
        <div className="flex items-center gap-2">
          {!isStreaming ? (
            <button
              onClick={startCamera}
              className="flex items-center gap-2 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Camera</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsPaused(!isPaused)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono font-medium border transition-colors ${
                  isPaused
                    ? 'bg-amber-950 text-amber-300 border-amber-700'
                    : 'bg-industrial-800 text-industrial-200 border-industrial-700 hover:bg-industrial-750'
                }`}
              >
                <Pause className="w-3.5 h-3.5" />
                <span>{isPaused ? 'Resume Stream' : 'Freeze'}</span>
              </button>
              <button
                onClick={stopCamera}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 text-xs font-mono font-medium transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3 rounded bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Inspection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Viewport (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-industrial-900 border border-industrial-800 rounded p-4 relative">
            {/* Viewport Header */}
            <div className="flex items-center justify-between mb-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-industrial-300 font-bold uppercase tracking-wider">
                <Camera className="w-4 h-4 text-emerald-400" />
                <span>Optical Video Feed</span>
              </div>
              <div className="flex items-center gap-3 text-industrial-400">
                <span className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      wsConnected ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  ></span>
                  <span>{wsConnected ? 'WS LINKED' : 'WS OFFLINE'}</span>
                </span>
                <span>|</span>
                <span>{streamFps} FPS</span>
              </div>
            </div>

            {/* Video + Canvas Overlay Container */}
            <div className="relative w-full aspect-video bg-black rounded border border-industrial-800 overflow-hidden flex items-center justify-center">
              {/* Scanline FX when live */}
              {isStreaming && !isPaused && (
                <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent h-12 animate-scanline z-10"></div>
              )}

              {/* Native Video Element */}
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-contain ${!isStreaming ? 'hidden' : ''}`}
              />

              {/* Overlay Canvas for Realtime Bounding Boxes */}
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none z-20"
              />

              {/* Placeholder when offline */}
              {!isStreaming && (
                <div className="flex flex-col items-center gap-3 text-industrial-600 font-mono text-xs text-center p-6">
                  <CameraOff className="w-12 h-12 text-industrial-700" />
                  <p className="text-industrial-400 font-medium">Camera Feed Inactive</p>
                  <p className="text-industrial-600 text-[11px] max-w-sm">
                    Click "Start Camera" above to initiate browser video capture and real-time YOLO weld detection.
                  </p>
                </div>
              )}
            </div>

            {/* Live Telemetry Banner */}
            <div className="mt-4 p-3 rounded bg-industrial-950 border border-industrial-800 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="text-industrial-400 uppercase text-[10px]">CURRENT EVALUATION:</span>
                <StatusBadge
                  status={currentResult ? currentResult.overall_status : 'NO_DETECTION'}
                  size="md"
                />
              </div>

              <div className="flex items-center gap-6">
                <div>
                  <span className="text-industrial-500 text-[10px] block">CONFIDENCE</span>
                  <span className="text-emerald-400 font-bold">
                    {currentResult && currentResult.confidence > 0
                      ? `${(currentResult.confidence * 100).toFixed(0)}%`
                      : '--'}
                  </span>
                </div>
                <div>
                  <span className="text-industrial-500 text-[10px] block">MODEL LATENCY</span>
                  <span className="text-industrial-200 font-bold">
                    {currentResult ? `${currentResult.inference_time_ms} ms` : '--'}
                  </span>
                </div>
                <div>
                  <span className="text-industrial-500 text-[10px] block">DETECTIONS</span>
                  <span className="text-industrial-200 font-bold">
                    {currentResult?.detections ? currentResult.detections.length : 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Configuration & Detection Feed (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Stream Settings */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-4 space-y-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-industrial-300 flex items-center justify-between">
              <span>Stream Controls</span>
              <Sliders className="w-3.5 h-3.5 text-industrial-400" />
            </h3>

            {/* Target FPS Selector */}
            <div>
              <div className="flex justify-between text-xs font-mono text-industrial-300 mb-1.5">
                <span>Inference Rate:</span>
                <span className="font-bold text-emerald-400">{targetFps} FPS</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
                {[5, 10, 15, 20].map((fps) => (
                  <button
                    key={fps}
                    onClick={() => setTargetFps(fps)}
                    className={`py-1 rounded border text-[11px] font-semibold transition-colors ${
                      targetFps === fps
                        ? 'bg-industrial-800 text-emerald-400 border-emerald-500/50'
                        : 'bg-industrial-950 text-industrial-400 border-industrial-800 hover:bg-industrial-850'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>

            {/* Live Confidence Cutoff */}
            <div>
              <div className="flex justify-between text-xs font-mono text-industrial-300 mb-1.5">
                <span>Detection Cutoff:</span>
                <span className="font-bold text-emerald-400">
                  {(confThreshold * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.85"
                step="0.05"
                value={confThreshold}
                onChange={(e) => setConfThreshold(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-industrial-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>

          {/* Real-time Detection List */}
          <div className="bg-industrial-900 border border-industrial-800 rounded p-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-industrial-300 mb-3 flex items-center justify-between">
              <span>Live Discontinuities</span>
              <span className="text-[10px] text-industrial-500 font-normal">Active Frame</span>
            </h3>

            {currentResult && currentResult.detections && currentResult.detections.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {currentResult.detections.map((det, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded bg-industrial-950 border border-industrial-800 text-xs font-mono flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-industrial-500 font-bold">#{idx + 1}</span>
                      <StatusBadge status={det.class_name} size="sm" />
                    </div>
                    <div className="text-right">
                      <span className="text-emerald-400 font-bold">
                        {(det.confidence * 100).toFixed(0)}%
                      </span>
                      <span className="text-[10px] text-industrial-500 block">
                        [{det.bbox.x1.toFixed(0)}, {det.bbox.y1.toFixed(0)}]
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs font-mono text-industrial-600 border border-dashed border-industrial-800 rounded">
                {isStreaming ? 'Scanning weld surface...' : 'Camera stream offline'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
