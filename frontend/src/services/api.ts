import {
  HealthResponse,
  SystemInfoResponse,
  InspectionResponse,
  HistoryResponse,
} from '../types';

// Supports both proxy (/api) and direct fallback (http://127.0.0.1:8000/api)
let API_BASE = '/api';

export class ApiError extends Error {
  code: string;
  status: number;
  details?: Record<string, any>;

  constructor(message: string, code = 'API_ERROR', status = 500, details?: Record<string, any>) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function fetchWithFallback(url: string, options?: RequestInit): Promise<Response> {
  try {
    const res = await fetch(url, options);
    if (res.status === 502 || res.status === 504) {
      throw new Error('Proxy Bad Gateway');
    }
    return res;
  } catch (err) {
    // If relative proxy fails, fallback directly to backend port 8000
    if (url.startsWith('/api')) {
      const directUrl = `http://127.0.0.1:8000${url}`;
      return fetch(directUrl, options);
    }
    throw err;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');

  if (!response.ok) {
    if (isJson) {
      const errData = await response.json();
      const code = errData?.error?.code || `HTTP_${response.status}`;
      const msg = errData?.error?.message || errData?.detail || response.statusText;
      throw new ApiError(msg, code, response.status, errData?.error?.details);
    }
    throw new ApiError(response.statusText, `HTTP_${response.status}`, response.status);
  }

  return response.json();
}

export const api = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetchWithFallback(`${API_BASE}/health`);
    return handleResponse<HealthResponse>(res);
  },

  async getSystemInfo(): Promise<SystemInfoResponse> {
    const res = await fetchWithFallback(`${API_BASE}/system`);
    return handleResponse<SystemInfoResponse>(res);
  },

  async inspectImage(
    file: File,
    confThreshold?: number,
    iouThreshold?: number
  ): Promise<InspectionResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const params = new URLSearchParams();
    if (confThreshold !== undefined) params.append('conf_threshold', confThreshold.toString());
    if (iouThreshold !== undefined) params.append('iou_threshold', iouThreshold.toString());

    const url = `${API_BASE}/inspection/image${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetchWithFallback(url, {
      method: 'POST',
      body: formData,
    });
    return handleResponse<InspectionResponse>(res);
  },

  async getHistory(
    status?: string,
    query?: string,
    page = 1,
    pageSize = 20
  ): Promise<HistoryResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      page_size: pageSize.toString(),
    });
    if (status && status !== 'ALL') params.append('status', status);
    if (query) params.append('q', query);

    const res = await fetchWithFallback(`${API_BASE}/inspection/history?${params.toString()}`);
    return handleResponse<HistoryResponse>(res);
  },

  async getInspectionById(id: string): Promise<InspectionResponse> {
    const res = await fetchWithFallback(`${API_BASE}/inspection/${id}`);
    return handleResponse<InspectionResponse>(res);
  },

  async clearHistory(): Promise<{ success: boolean; message: string }> {
    const res = await fetchWithFallback(`${API_BASE}/inspection/history`, {
      method: 'DELETE',
    });
    return handleResponse(res);
  },

  async getTestSamples(): Promise<{ success: boolean; samples: Array<{ filename: string; category: string; label: string }> }> {
    const res = await fetchWithFallback(`${API_BASE}/inspection/samples`);
    return handleResponse(res);
  },

  async inspectSample(filename: string, confThreshold?: number): Promise<InspectionResponse> {
    const params = new URLSearchParams();
    if (confThreshold !== undefined) params.append('conf_threshold', confThreshold.toString());
    const res = await fetchWithFallback(`${API_BASE}/inspection/samples/${encodeURIComponent(filename)}/inspect?${params.toString()}`);
    return handleResponse<InspectionResponse>(res);
  },

  async getMetricsSummary(): Promise<{
    success: boolean;
    metrics: any;
    total_model_inferences: number;
    is_model_loaded: boolean;
  }> {
    const res = await fetchWithFallback(`${API_BASE}/inspection/metrics/summary`);
    return handleResponse(res);
  },
};
