from contextlib import asynccontextmanager
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.core.config import settings
from backend.app.core.logging import setup_logging, logger
from backend.app.core.exceptions import AppException, app_exception_handler, global_exception_handler
from backend.app.services.inference_service import inference_service

from backend.app.api.routes.health import router as health_router
from backend.app.api.routes.system import router as system_router
from backend.app.api.routes.inspection import router as inspection_router
from backend.app.api.routes.webcam import router as webcam_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize logging & load YOLO model once into memory
    setup_logging(settings.log_level)
    logger.info("==================================================")
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    logger.info("Initializing YOLO inference service...")
    logger.info("==================================================")
    
    success = inference_service.load_model()
    if not success:
        logger.warning(
            "YOLO Model could not be loaded at startup! "
            "Inference requests will fail until model weights are available."
        )
    yield
    # Shutdown: Cleanup resources
    logger.info("Shutting down Weld Inspection backend...")

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Industrial Weld Quality Inspection API using YOLOv8 object detection.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception Handlers
app.add_exception_handler(AppException, app_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# Request Timing & Logging Middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.perf_counter()
    response = await call_next(request)
    process_time_ms = (time.perf_counter() - start_time) * 1000
    response.headers["X-Process-Time-Ms"] = f"{process_time_ms:.2f}"
    return response

# Register API Routers
app.include_router(health_router, prefix="/api")
app.include_router(system_router, prefix="/api")
app.include_router(inspection_router, prefix="/api")
app.include_router(webcam_router, prefix="/api")

@app.get("/")
async def root():
    return {
        "app": settings.app_name,
        "version": settings.app_version,
        "status": "online",
        "docs": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host=settings.host, port=settings.port, reload=True)
