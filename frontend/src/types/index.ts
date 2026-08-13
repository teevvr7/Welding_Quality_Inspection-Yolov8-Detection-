export interface BBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Detection {
  class_id: number;
  class_name: 'DEFECT' | 'GOOD' | string;
  confidence: number;
  bbox: BBox;
  description?: string;
}

export interface ImageDimensions {
  width: number;
  height: number;
  channels: number;
}

export interface InspectionPrediction {
  overall_status: 'DEFECT' | 'GOOD' | 'NO_DETECTION' | string;
  confidence: number;
  defect_count: number;
  good_count: number;
  total_detections: number;
  detections: Detection[];
  summary: string;
}

export interface InspectionResponse {
  success: boolean;
  inspection_id: string;
  timestamp: string;
  filename?: string;
  prediction: InspectionPrediction;
  inference_time_ms: number;
  total_processing_time_ms: number;
  image_dimensions: ImageDimensions;
  annotated_image_base64?: string;
  thumbnail_base64?: string;
}

export interface InspectionHistoryItem {
  inspection_id: string;
  timestamp: string;
  filename?: string;
  overall_status: 'DEFECT' | 'GOOD' | 'NO_DETECTION' | string;
  confidence: number;
  defect_count: number;
  good_count: number;
  total_detections: number;
  inference_time_ms: number;
  image_dimensions: ImageDimensions;
  thumbnail_base64?: string;
}

export interface SessionStats {
  total_inspections: number;
  good_count: number;
  defect_count: number;
  no_detection_count: number;
  defect_rate_percent: number;
  good_rate_percent: number;
  avg_confidence_percent: number;
  avg_inference_latency_ms: number;
  min_latency_ms: number;
  max_latency_ms: number;
  status_distribution: {
    GOOD: number;
    DEFECT: number;
    NO_DETECTION: number;
  };
  confidence_buckets: Record<string, number>;
  latency_history: Array<{
    id: string;
    latency_ms: number;
    status: string;
  }>;
}

export interface HistoryResponse {
  success: boolean;
  total_count: number;
  filtered_count: number;
  page: number;
  page_size: number;
  items: InspectionHistoryItem[];
  session_stats: SessionStats;
}

export interface SystemInfoResponse {
  app_name: string;
  app_version: string;
  environment: string;
  model_name: string;
  model_task: string;
  model_path: string;
  model_file_exists: boolean;
  model_file_size_mb: number;
  device: string;
  confidence_threshold: number;
  iou_threshold: number;
  image_size: number;
  class_mapping: Record<string, string>;
  class_descriptions: Record<string, string>;
  defect_business_rule: string;
  system_metrics: {
    platform: string;
    python_version: string;
    cpu_utilization_percent: number;
    memory_utilization_percent: number;
    available_memory_mb: number;
    total_inferences_processed: number;
    avg_inference_latency_ms: number;
    target_benchmark_ms: number;
  };
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  timestamp: string;
  uptime_seconds: number;
  version: string;
}

export interface LiveFrameResult {
  success: boolean;
  overall_status: 'DEFECT' | 'GOOD' | 'NO_DETECTION' | string;
  confidence: number;
  defect_count: number;
  good_count: number;
  detections: Detection[];
  inference_time_ms: number;
  timestamp_sent?: number;
  timestamp_processed?: string;
  frame_dimensions?: { width: number; height: number };
}
