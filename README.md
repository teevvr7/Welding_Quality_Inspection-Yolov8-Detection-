# Industrial YOLO Weld Inspection Quality Control Web Application

[![FastAPI](https://img.shields.io/badge/FastAPI-0.121+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![YOLOv8](https://img.shields.io/badge/Ultralytics-YOLOv8-00599C.svg?logo=python&logoColor=white)](https://ultralytics.com)
[![React](https://img.shields.io/badge/React-19_/_TypeScript-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8.0+-646CFF.svg?logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

A production-grade, industrial-oriented web application for automated weld quality inspection using YOLOv8 object detection. The system provides automated flaw detection, live optical camera inspection, session telemetry, audit logging, and ISO compliance verification.

> [!IMPORTANT]
> **Industrial Disclaimer**: This system is an automated weld inspection assistance tool. Machine-learning model predictions should be validated against appropriate industrial quality-control procedures and non-destructive testing (NDT) standards before final operational acceptance.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Key Features](#3-key-features)
4. [Model Information](#4-model-information)
5. [Class Mapping Configuration](#5-class-mapping-configuration)
6. [Project Structure](#6-project-structure)
7. [Installation & Setup](#7-installation--setup)
8. [Environment Configuration](#8-environment-configuration)
9. [Running the Backend](#9-running-the-backend)
10. [Running the Frontend](#10-running-the-frontend)
11. [Automated Testing](#11-automated-testing)
12. [Benchmarking & Verification](#12-benchmarking--verification)
13. [Webcam & Live Stream Setup](#13-webcam--live-stream-setup)
14. [Docker Deployment](#14-docker-deployment)
15. [Troubleshooting](#15-troubleshooting)
16. [API Documentation](#16-api-documentation)
17. [Limitations](#17-limitations)

---

## 1. Project Overview
In modern manufacturing, welding integrity is critical to structural safety. This application bridges deep-learning computer vision with a workstation-grade user interface designed for shop-floor quality engineers:
- **Instant Optical Analysis**: Sub-100ms bounding box localization on radiographic and optical weld images.
- **Conservative QC Logic**: If *any* weld defect (crack, porosity, lack of fusion) is detected, the entire sample is flagged as `DEFECT`.
- **Real-Time Video Feed**: High-throughput live inspection via WebSockets with configurable FPS throttling.
- **Industrial Visual Language**: High-contrast, color-coded bounding boxes with corner bracket reticles and readable badge headers.

---

## 2. Architecture

```
                                  [ Browser Client ]
                                  React + TypeScript
                                          |
                      +-------------------+-------------------+
                      |                                       |
             HTTP Multi-part Upload                  WebSocket Video Stream
             (POST /api/inspection/image)            (WS /api/ws/inspection)
                      |                                       |
                      v                                       v
               +-----------------------------------------------------+
               |                   FastAPI Backend                   |
               |                                                     |
               |  +-----------------------------------------------+  |
               |  | Singleton Inference Service (Loaded on Start) |  |
               |  | YOLOv8 Engine (imgsz=640, PyTorch CPU/CUDA)   |  |
               |  +-----------------------------------------------+  |
               |                                                     |
               |  - Magic-byte validation & secure decoding          |
               |  - Anti-aliased industrial annotation renderer       |
               |  - In-memory session history & KPI aggregation       |
               +-----------------------------------------------------+
```

---

## 3. Key Features
- **Operational Dashboard**: Live session analytics, good vs. defect quality ratio, defect rate percentage, confidence score distribution, and latency profile.
- **Image Inspector**: Drag-and-drop file upload, confidence threshold slider (10% to 90%), split toggle between annotated and raw images, detection coordinate table, and one-click JSON/JPEG download.
- **Live Camera Inspection**: Native browser video feed (`navigator.mediaDevices.getUserMedia`), real-time WebSocket inference, frame rate throttle (5–20 FPS), dynamic canvas overlay rendering, and stream freezing.
- **Audit History**: Filterable session logs with thumbnail previews, timestamp tracking, and detailed inspection modal views.
- **System & Telemetry Page**: Real-time CPU, RAM, model weight size, and active class mapping configuration.

---

## 4. Model Information
- **Model Architecture**: Ultralytics YOLOv8 Object Detector (`model/best.pt`)
- **Parameters**: 3,011,238 (8.2 GFLOPs, 130 layers)
- **Input Resolution**: 640 x 640 px
- **Average Inference Latency**: ~80–99 ms (CPU) / < 15 ms (CUDA GPU)
- **Benchmark Target**: < 200 ms (Met)

---

## 5. Class Mapping Configuration
Centralized in [`config/model.yaml`](file:///D:/Management/upm/SEM8/Paid_Data_Science/An%20Important_Syllabus/Deep%20Learning/Chapter17-ObjectDetection/Task/YOLO-Project/Weld-Webapp/config/model.yaml):

| Class ID | Semantic Label | Description | QC Status |
| :---: | :---: | :--- | :---: |
| **`0`** | **`DEFECT`** | Crack, porosity, slag inclusion, lack of penetration, burn-through | **REJECT / FAIL** |
| **`1`** | **`GOOD`** | Uniform bead profile, solid penetration, acceptable geometry | **ACCEPT / PASS** |

---

## 6. Project Structure

```
Weld-Webapp/
├── backend/
│   ├── app/
│   │   ├── api/routes/          # REST & WebSocket route handlers
│   │   ├── core/                # Central config, logging, exceptions
│   │   ├── schemas/             # Pydantic domain models
│   │   ├── services/            # YOLO inference & inspection history services
│   │   ├── utils/               # Image decoding, magic bytes, annotation
│   │   └── main.py              # FastAPI app with lifespan startup loader
│   ├── tests/                   # Automated pytest suite & regression tests
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # Navbar, Sidebar, StatusBadge
│   │   ├── pages/               # Dashboard, Inspection, Live, History, System
│   │   ├── services/            # API client
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── config/
│   └── model.yaml               # Centralized model & business rule config
├── model/
│   └── best.pt                  # Trained YOLOv8 model weights
├── scripts/
│   ├── verify_model.py          # Model verification & sanity check
│   ├── benchmark.py             # Inference latency & throughput benchmark
│   └── smoke_test.py            # Quick prediction check
├── docs/                        # Architecture, API, Deployment guides
├── .env.example
├── docker-compose.yml
└── Makefile
```

---

## 7. Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 18+ & npm
- (Optional) Docker & Docker Compose

### Step 1: Clone & Configure
```bash
git clone <repo-url>
cd Weld-Webapp
cp .env.example .env
```

### Step 2: Install Dependencies
```bash
# Backend
pip install -r backend/requirements.txt

# Frontend
cd frontend && npm install && cd ..
```

---

## 8. Environment Configuration
See [`.env.example`](file:///D:/Management/upm/SEM8/Paid_Data_Science/An%20Important_Syllabus/Deep%20Learning/Chapter17-ObjectDetection/Task/YOLO-Project/Weld-Webapp/.env.example):
```ini
MODEL_PATH=model/best.pt
CONFIDENCE_THRESHOLD=0.50
IOU_THRESHOLD=0.45
IMAGE_SIZE=640
DEVICE=cpu
MAX_UPLOAD_SIZE_MB=15
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## 9. Running the Backend
```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation will be live at `http://localhost:8000/docs`.

---

## 10. Running the Frontend
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 11. Automated Testing
Run regression and inference test suites:
```bash
python -m pytest backend/tests/test_class_mapping_regression.py backend/tests/test_inference.py -v
```

---

## 12. Benchmarking & Verification

### Verify Model Weights & Class Mapping
```bash
python scripts/verify_model.py
```

### Run Latency & Throughput Benchmark
```bash
python scripts/benchmark.py
```

---

## 13. Webcam & Live Stream Setup
1. Launch the frontend and navigate to **Live Inspection**.
2. Click **Start Camera** and approve browser permission.
3. Select your target frame rate (e.g. 10 FPS).
4. Real-time predictions will stream over WebSocket (`/api/ws/inspection`) and render directly onto the video overlay.

---

## 14. Docker Deployment
```bash
docker-compose up -d --build
```
- Frontend UI: `http://localhost:80`
- Backend API: `http://localhost:8000/docs`

---

## 15. Troubleshooting
- **Model Not Found**: Verify `model/best.pt` exists and path in `config/model.yaml` matches.
- **Camera Access Blocked**: Ensure HTTPS or `localhost` is used, and browser camera permissions are granted.
- **High Latency**: Reduce live inference rate to 5–10 FPS or configure `DEVICE=cuda` if an NVIDIA GPU is present.

---

## 16. API Documentation
Interactive Swagger UI documentation is available at `http://localhost:8000/docs`. For schema details, see [`docs/api.md`](file:///D:/Management/upm/SEM8/Paid_Data_Science/An%20Important_Syllabus/Deep%20Learning/Chapter17-ObjectDetection/Task/YOLO-Project/Weld-Webapp/docs/api.md).

---

## 17. Limitations
- Optimal defect localization requires adequate surface lighting and focused imagery.
- Severe optical glare or extreme angles may require manual re-inspection.
