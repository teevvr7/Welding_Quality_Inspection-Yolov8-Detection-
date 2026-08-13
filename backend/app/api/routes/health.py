import time
from datetime import datetime, timezone
from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.schemas.health import HealthResponse
from backend.app.services.inference_service import inference_service

router = APIRouter(tags=["Health"])
_START_TIME = time.time()

@router.get("/health", response_model=HealthResponse)
async def get_health():
    uptime = time.time() - _START_TIME
    status_str = "healthy" if inference_service.is_loaded else "degraded"
    return HealthResponse(
        status=status_str,
        model_loaded=inference_service.is_loaded,
        timestamp=datetime.now(timezone.utc).isoformat(),
        uptime_seconds=round(uptime, 2),
        version=settings.app_version
    )
