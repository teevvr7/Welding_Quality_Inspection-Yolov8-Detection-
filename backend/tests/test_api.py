import io
from datetime import datetime, timezone
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.app.main import app
from backend.app.services.inference_service import inference_service

@pytest.fixture(scope="module")
def client():
    inference_service.load_model()
    with TestClient(app) as c:
        yield c

def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True
    assert "uptime_seconds" in data

def test_system_info_endpoint(client):
    resp = client.get("/api/system")
    assert resp.status_code == 200
    data = resp.json()
    assert "app_name" in data
    assert "class_mapping" in data
    assert data["class_mapping"]["0"] == "DEFECT"
    assert data["class_mapping"]["1"] == "GOOD"
    assert data["model_file_exists"] is True

def test_metrics_summary_endpoint(client):
    resp = client.get("/api/inspection/metrics/summary")
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    assert "metrics" in data

def test_upload_image_endpoint(client):
    # Create simple synthetic test JPEG
    img = Image.new("RGB", (640, 640), color=(120, 120, 120))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    files = {"file": ("test_weld.jpg", buf.getvalue(), "image/jpeg")}
    resp = client.post("/api/inspection/image", files=files)
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    assert "prediction" in data
    assert "inspection_id" in data
    assert data["image_dimensions"]["width"] == 640

def test_invalid_file_upload(client):
    files = {"file": ("corrupt.txt", b"This is not an image", "text/plain")}
    resp = client.post("/api/inspection/image", files=files)
    assert resp.status_code == 400
    data = resp.json()
    assert data["success"] is False
    assert data["error"]["code"] == "INVALID_IMAGE"

def test_history_pagination(client):
    resp = client.get("/api/inspection/history?page=1&page_size=10")
    assert resp.status_code == 200
    data = resp.json()
    assert data["success"] is True
    assert "items" in data
