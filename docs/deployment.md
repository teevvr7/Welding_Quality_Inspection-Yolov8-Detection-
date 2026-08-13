# Deployment Guide - Production Weld Quality Inspection

## 1. Local Development Mode

### Backend
```bash
# In project root:
python -m venv .venv
# On Windows: .venv\Scripts\activate
# On Linux/macOS: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Accessible at http://localhost:5173
```

---

## 2. Docker Deployment

Deploy the entire stack with Docker Compose:
```bash
docker-compose up -d --build
```
- Frontend: `http://localhost:80`
- Backend API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

---

## 3. Verification & Benchmark Execution

```bash
# Verify Model and Class Mapping
python scripts/verify_model.py

# Benchmark Inference Latency and Throughput
python scripts/benchmark.py

# Run Smoke Tests
python scripts/smoke_test.py
```
