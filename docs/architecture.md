# System Architecture - Production YOLO Weld Inspection System

## 1. Overview
The Weld Quality Inspection System is a production-oriented computer vision platform engineered to perform automated defect localization and classification on weld seams.

The system enforces a conservative industrial inspection policy: **If any weld discontinuity or flaw (Class 0) is detected within a specimen, the entire specimen is designated as `DEFECT` for manual secondary verification.**

```
+-----------------------------------------------------------------------+
|                            Web Client (React + TS)                    |
|  +----------------+  +------------------+  +-----------------------+  |
|  |   Dashboard    |  | Image Inspection |  | Live Stream (Canvas)  |  |
|  +----------------+  +------------------+  +-----------------------+  |
+-----------------------------------------------------------------------+
                                  |
            HTTP REST / JSON      |      WebSocket Frame Streaming
            (Multi-part upload)   |      (Throttled base64)
                                  v
+-----------------------------------------------------------------------+
|                          FastAPI Backend                              |
|  +-----------------------------------------------------------------+  |
|  | Lifespan Model Loader -> Singleton YOLOv8 Inference Engine      |  |
|  | - Class 0: DEFECT (Discontinuity / Porosity / Crack)            |  |
|  | - Class 1: GOOD   (Uniform Bead / Solid Penetration)            |  |
|  +-----------------------------------------------------------------+  |
|  | Image Preprocessing & Magic Byte Security Validation            |  |
|  | Industrial Bounding Box Rendering (Anti-Aliased High-Contrast)  |  |
|  | Session History Repository & Realtime Latency Telemetry         |  |
+-----------------------------------------------------------------------+
```

## 2. Centralized Model Configuration
Model mapping and inference parameters are declared centrally in `config/model.yaml`:
```yaml
model:
  path: "model/best.pt"
  imgsz: 640
  conf_threshold: 0.50
  iou_threshold: 0.45

classes:
  mapping:
    0: "DEFECT"
    1: "GOOD"
```

## 3. High-Performance Live Stream Pipeline
- Native browser `navigator.mediaDevices.getUserMedia()` captures frames.
- Frame capture loop throttles rate to user-selected FPS (5-20 FPS) with backpressure protection.
- WebSocket `/api/ws/inspection` processes numpy arrays in memory and returns coordinates.
- Browser renders bounding boxes dynamically on an overlay HTML5 Canvas.
