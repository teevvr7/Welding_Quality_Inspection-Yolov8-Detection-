from typing import Dict, Any, Optional
from pydantic import BaseModel, Field

class HealthResponse(BaseModel):
    status: str = Field("healthy", description="Service health state: healthy, degraded, or unhealthy")
    model_loaded: bool = Field(..., description="Whether YOLO model is loaded in memory")
    timestamp: str = Field(..., description="Current ISO 8601 server timestamp")
    uptime_seconds: float = Field(..., description="Seconds since backend startup")
    version: str = Field(..., description="Application version")

class SystemInfoResponse(BaseModel):
    app_name: str
    app_version: str
    environment: str
    model_name: str
    model_task: str
    model_path: str
    model_file_exists: bool
    model_file_size_mb: float
    device: str
    confidence_threshold: float
    iou_threshold: float
    image_size: int
    class_mapping: Dict[int, str]
    class_descriptions: Dict[int, str]
    defect_business_rule: str
    system_metrics: Dict[str, Any]
