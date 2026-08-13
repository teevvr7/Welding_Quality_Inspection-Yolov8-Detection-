# API Specification - Weld Inspection REST & WebSocket Endpoints

## Endpoints Summary

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, model status, and uptime |
| `GET` | `/api/system` | Model parameters, device telemetry, and hardware stats |
| `POST` | `/api/inspection/image` | Analyzes uploaded weld image (multipart/form-data) |
| `GET` | `/api/inspection/history` | Paginated query of session inspections |
| `GET` | `/api/inspection/{id}` | Detailed inspection record with full base64 images |
| `DELETE` | `/api/inspection/history` | Clears current in-memory inspection session |
| `GET` | `/api/inspection/metrics/summary` | Aggregated dashboard KPI telemetry |
| `WS` | `/api/ws/inspection` | Real-time WebSocket video frame inference |
| `POST` | `/api/inspection/frame` | Single frame inference HTTP endpoint |

---

## 1. Inspect Uploaded Image
`POST /api/inspection/image`

### Request (Multipart Form)
- `file`: Image binary (JPEG, PNG, WebP, BMP)
- `conf_threshold`: (Optional float, default `0.50`)
- `iou_threshold`: (Optional float, default `0.45`)

### Response (JSON)
```json
{
  "success": true,
  "inspection_id": "8f38c35a-94cd-4bfa-94cd-9e85aba7b2a2",
  "timestamp": "2026-08-13T03:30:00Z",
  "filename": "bad_weld_sample.jpg",
  "prediction": {
    "overall_status": "DEFECT",
    "confidence": 0.894,
    "defect_count": 1,
    "good_count": 0,
    "total_detections": 1,
    "detections": [
      {
        "class_id": 0,
        "class_name": "DEFECT",
        "confidence": 0.8944,
        "bbox": {
          "x1": 84.76,
          "y1": 160.67,
          "x2": 306.90,
          "y2": 307.13
        },
        "description": "Defective weld (crack, porosity, slag inclusion)"
      }
    ],
    "summary": "DEFECT DETECTED: Found 1 defective region(s) out of 1 inspected weld area(s)."
  },
  "inference_time_ms": 82.4,
  "total_processing_time_ms": 94.1,
  "image_dimensions": {
    "width": 640,
    "height": 640,
    "channels": 3
  },
  "annotated_image_base64": "<base64_encoded_jpeg>",
  "thumbnail_base64": "<base64_encoded_thumbnail>"
}
```
