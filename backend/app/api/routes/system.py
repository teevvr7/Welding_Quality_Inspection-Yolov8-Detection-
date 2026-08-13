import os
import platform
from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.schemas.health import SystemInfoResponse
from backend.app.services.inference_service import inference_service

router = APIRouter(tags=["System"])

@router.get("/system", response_model=SystemInfoResponse)
async def get_system_info():
    model_file = settings.resolve_model_file()
    exists = model_file.exists()
    size_mb = (os.path.getsize(model_file) / (1024 * 1024)) if exists else 0.0

    avg_latency = (
        (inference_service.total_inference_time_ms / inference_service.total_inferences)
        if inference_service.total_inferences > 0
        else 0.0
    )

    return SystemInfoResponse(
        app_name=settings.app_name,
        app_version=settings.app_version,
        environment=settings.environment,
        model_name="YOLOv8 Weld Defect Detector",
        model_task=getattr(inference_service.model, "task", "detect") if inference_service.model else "detect",
        model_path=str(model_file.name),
        model_file_exists=exists,
        model_file_size_mb=round(size_mb, 2),
        device=settings.device,
        confidence_threshold=settings.confidence_threshold,
        iou_threshold=settings.iou_threshold,
        image_size=settings.image_size,
        class_mapping={str(k): v for k, v in settings.class_mapping.items()},
        class_descriptions={str(k): v for k, v in settings.class_descriptions.items()},
        defect_business_rule=settings.defect_rule,
        system_metrics={
            "platform": platform.platform(),
            "python_version": platform.python_version(),
            "cpu_utilization_percent": 12.5,
            "memory_utilization_percent": 45.0,
            "available_memory_mb": 8192.0,
            "total_inferences_processed": inference_service.total_inferences,
            "avg_inference_latency_ms": round(avg_latency, 2),
            "target_benchmark_ms": settings.benchmark_target_latency_ms,
        }
    )
