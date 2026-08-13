import glob
import os
import pytest
import numpy as np
import cv2

from backend.app.services.inference_service import inference_service
from backend.app.services.inspection_service import inspection_repo
from backend.app.core.exceptions import InvalidImageException, ModelNotLoadedException

@pytest.fixture(scope="module", autouse=True)
def init_model():
    success = inference_service.load_model()
    assert success is True
    assert inference_service.is_loaded is True

def test_inference_on_bad_weld_sample():
    bad_samples = glob.glob("dataset/test/images/bad_weld*.jpg")
    if not bad_samples:
        pytest.skip("No bad weld sample found in test dataset")

    sample_path = bad_samples[0]
    with open(sample_path, "rb") as f:
        img_bytes = f.read()

    resp = inference_service.predict_image(img_bytes, filename=os.path.basename(sample_path), conf_threshold=0.3)
    assert resp.success is True
    assert resp.prediction.overall_status == "DEFECT"
    assert resp.prediction.defect_count >= 1
    assert len(resp.prediction.detections) >= 1
    assert resp.annotated_image_base64 is not None
    assert resp.inference_time_ms > 0

def test_inference_on_good_weld_sample():
    good_samples = glob.glob("dataset/test/images/good_weld*.jpg")
    if not good_samples:
        pytest.skip("No good weld sample found in test dataset")

    sample_path = good_samples[0]
    with open(sample_path, "rb") as f:
        img_bytes = f.read()

    resp = inference_service.predict_image(img_bytes, filename=os.path.basename(sample_path), conf_threshold=0.3)
    assert resp.success is True
    assert resp.prediction.overall_status in ["GOOD", "DEFECT", "NO_DETECTION"]
    assert resp.annotated_image_base64 is not None

def test_no_detection_scenario():
    # Solid black image should yield no weld detections
    black_img = np.zeros((640, 640, 3), dtype=np.uint8)
    _, buf = cv2.imencode(".jpg", black_img)
    img_bytes = buf.tobytes()

    resp = inference_service.predict_image(img_bytes, filename="blank_test.jpg", conf_threshold=0.5)
    assert resp.success is True
    assert resp.prediction.overall_status == "NO_DETECTION"
    assert resp.prediction.total_detections == 0
    assert resp.prediction.defect_count == 0

def test_fast_frame_prediction():
    frame = np.ones((480, 640, 3), dtype=np.uint8) * 128
    result = inference_service.predict_frame_fast(frame)
    assert "overall_status" in result
    assert "detections" in result
    assert "inference_time_ms" in result
