import os
from pathlib import Path
from typing import Dict, List
import yaml
from pydantic import BaseModel, Field

# Base Directory: root of Weld-Webapp
ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent

def load_yaml_config() -> dict:
    config_paths = [
        ROOT_DIR / "config" / "model.yaml",
        Path("config/model.yaml"),
        Path("../config/model.yaml"),
    ]
    for p in config_paths:
        if p.exists():
            with open(p, "r", encoding="utf-8") as f:
                return yaml.safe_load(f) or {}
    return {}

_yaml_cfg = load_yaml_config()

class Settings(BaseModel):
    app_name: str = "Weld Inspection Quality System"
    app_version: str = "1.0.0"
    environment: str = os.getenv("ENVIRONMENT", "production")
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = int(os.getenv("PORT", 8000))
    log_level: str = os.getenv("LOG_LEVEL", "INFO")

    # Model Configuration
    model_path: str = os.getenv(
        "MODEL_PATH",
        _yaml_cfg.get("model", {}).get("path", "model/best.pt")
    )
    confidence_threshold: float = float(
        os.getenv("CONFIDENCE_THRESHOLD", _yaml_cfg.get("model", {}).get("conf_threshold", 0.50))
    )
    iou_threshold: float = float(
        os.getenv("IOU_THRESHOLD", _yaml_cfg.get("model", {}).get("iou_threshold", 0.45))
    )
    image_size: int = int(
        os.getenv("IMAGE_SIZE", _yaml_cfg.get("model", {}).get("imgsz", 640))
    )
    device: str = os.getenv("DEVICE", _yaml_cfg.get("model", {}).get("device", "cpu"))

    # Centralized Class Mapping (Class 0: DEFECT, Class 1: GOOD)
    class_mapping: Dict[int, str] = _yaml_cfg.get("classes", {}).get("mapping", {
        0: "DEFECT",
        1: "GOOD"
    })
    class_descriptions: Dict[int, str] = _yaml_cfg.get("classes", {}).get("descriptions", {
        0: "Defective weld (crack, porosity, slag inclusion, lack of penetration, burn-through)",
        1: "Good weld (uniform bead, solid penetration, acceptable profile)"
    })

    # Business Rules
    defect_rule: str = _yaml_cfg.get("business_rules", {}).get("defect_rule", "ANY_DEFECT")
    no_detection_status: str = _yaml_cfg.get("business_rules", {}).get("no_detection_status", "NO_DETECTION")

    # Limits & Security
    max_upload_size_mb: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", 15))
    cors_origins: List[str] = [
        origin.strip() for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:8000"
        ).split(",") if origin.strip()
    ]

    # Webcam / Stream Settings
    webcam_inference_fps: int = int(os.getenv("WEBCAM_INFERENCE_FPS", 10))
    webcam_frame_max_width: int = int(os.getenv("WEBCAM_FRAME_MAX_WIDTH", 640))
    benchmark_target_latency_ms: float = float(
        _yaml_cfg.get("inference", {}).get("benchmark_target_latency_ms", 200.0)
    )

    def resolve_model_file(self) -> Path:
        """Locates the model file across common fallback paths."""
        candidates = [
            Path(self.model_path),
            ROOT_DIR / self.model_path,
            ROOT_DIR / "model" / "best.pt",
            ROOT_DIR / "models" / "best.pt",
            Path("model/best.pt"),
            Path("models/best.pt"),
            Path("best.pt"),
        ]
        for c in candidates:
            if c.exists() and c.is_file():
                return c.resolve()
        return (ROOT_DIR / self.model_path).resolve()

settings = Settings()
