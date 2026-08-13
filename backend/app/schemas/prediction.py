from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class BBox(BaseModel):
    x1: float = Field(..., description="Top-left X coordinate")
    y1: float = Field(..., description="Top-left Y coordinate")
    x2: float = Field(..., description="Bottom-right X coordinate")
    y2: float = Field(..., description="Bottom-right Y coordinate")

class Detection(BaseModel):
    class_id: int = Field(..., description="Model class ID (0: DEFECT, 1: GOOD)")
    class_name: str = Field(..., description="Semantic class label (DEFECT or GOOD)")
    confidence: float = Field(..., description="Detection confidence score (0.0 to 1.0)")
    bbox: BBox = Field(..., description="Bounding box coordinates in pixels")
    description: Optional[str] = Field(None, description="Detailed defect or quality description")

class InspectionPrediction(BaseModel):
    overall_status: str = Field(..., description="Overall inspection result: GOOD, DEFECT, or NO_DETECTION")
    confidence: float = Field(..., description="Primary / representative confidence score (0.0 to 1.0)")
    defect_count: int = Field(0, description="Total defective regions detected")
    good_count: int = Field(0, description="Total good weld regions detected")
    total_detections: int = Field(0, description="Total weld regions detected")
    detections: List[Detection] = Field(default_factory=list, description="List of all detected weld regions")
    summary: str = Field(..., description="Human-readable industrial summary of the inspection result")

class ImageDimensions(BaseModel):
    width: int
    height: int
    channels: int = 3

class InspectionResponse(BaseModel):
    success: bool = True
    inspection_id: str = Field(..., description="Unique inspection identifier")
    timestamp: str = Field(..., description="ISO 8601 timestamp of the inspection")
    filename: Optional[str] = Field(None, description="Original image filename")
    prediction: InspectionPrediction
    inference_time_ms: float = Field(..., description="YOLO model execution time in milliseconds")
    total_processing_time_ms: float = Field(..., description="End-to-end processing time including pre/postprocessing")
    image_dimensions: ImageDimensions
    annotated_image_base64: Optional[str] = Field(None, description="Processed image with high-contrast bounding boxes (JPEG base64)")
    thumbnail_base64: Optional[str] = Field(None, description="Compact thumbnail for history and previews")

class FrameInferenceRequest(BaseModel):
    frame_base64: str = Field(..., description="Base64 encoded JPEG/PNG frame from browser camera")
    conf_threshold: Optional[float] = Field(None, ge=0.05, le=1.0)

class FrameInferenceResponse(BaseModel):
    success: bool = True
    overall_status: str
    confidence: float
    detections: List[Detection]
    inference_time_ms: float
    fps: float
    timestamp: str

class InspectionHistoryItem(BaseModel):
    inspection_id: str
    timestamp: str
    filename: Optional[str]
    overall_status: str
    confidence: float
    defect_count: int
    good_count: int
    total_detections: int
    inference_time_ms: float
    image_dimensions: ImageDimensions
    thumbnail_base64: Optional[str] = None

class HistoryResponse(BaseModel):
    success: bool = True
    total_count: int
    filtered_count: int
    page: int
    page_size: int
    items: List[InspectionHistoryItem]
    session_stats: Dict[str, Any]
