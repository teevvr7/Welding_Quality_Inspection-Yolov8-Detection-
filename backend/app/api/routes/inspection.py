from typing import Optional
import os
import glob
from fastapi import APIRouter, File, UploadFile, Query, Path as FPath, status
from fastapi.responses import JSONResponse

from backend.app.schemas.prediction import InspectionResponse, HistoryResponse
from backend.app.core.exceptions import AppException
from backend.app.utils.validation import validate_image_upload
from backend.app.services.inference_service import inference_service
from backend.app.services.inspection_service import inspection_repo

router = APIRouter(prefix="/inspection", tags=["Inspection"])

@router.post("/image", response_model=InspectionResponse)
async def inspect_uploaded_image(
    file: UploadFile = File(..., description="Weld image file (JPEG, PNG, WebP, BMP)"),
    conf_threshold: Optional[float] = Query(None, ge=0.05, le=1.0, description="Override confidence threshold"),
    iou_threshold: Optional[float] = Query(None, ge=0.1, le=0.9, description="Override IoU threshold"),
):
    """
    Analyzes an uploaded weld image:
    1. Validates magic bytes and file size.
    2. Runs YOLOv8 object detection.
    3. Categorizes weld regions into DEFECT (0) and GOOD (1).
    4. Applies conservative defect evaluation rule.
    5. Returns detection coordinates, overall status, and high-visibility annotated image.
    """
    image_bytes = await validate_image_upload(file)

    response = inference_service.predict_image(
        image_bytes=image_bytes,
        filename=file.filename,
        conf_threshold=conf_threshold,
        iou_threshold=iou_threshold,
        return_annotated=True
    )

    # Save to session history
    inspection_repo.add(response)

    return response

@router.get("/history", response_model=HistoryResponse)
async def get_inspection_history(
    status: Optional[str] = Query(None, description="Filter by status: ALL, GOOD, DEFECT, NO_DETECTION"),
    q: Optional[str] = Query(None, description="Search query by filename or inspection ID"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page")
):
    """Retrieves paginated inspection records from the session store."""
    return inspection_repo.query(
        status_filter=status,
        search_query=q,
        page=page,
        page_size=page_size
    )

@router.delete("/history")
async def clear_inspection_history():
    """Clears all in-memory session inspection records."""
    inspection_repo.clear()
    return {"success": True, "message": "Inspection session history cleared successfully."}

@router.get("/samples")
async def get_test_samples():
    """Returns a list of preloaded test images for quick 1-click UI evaluation."""
    samples = []
    test_files = glob.glob("dataset/test/images/*.*")
    for f in test_files[:12]:
        name = os.path.basename(f)
        is_bad = "bad" in name.lower() or "crack" in name.lower() or "slag" in name.lower() or "poor" in name.lower()
        samples.append({
            "filename": name,
            "category": "DEFECT" if is_bad else "GOOD",
            "label": "Defective Weld Sample" if is_bad else "Good Weld Sample"
        })
    return {"success": True, "samples": samples}

@router.get("/samples/{filename}/inspect", response_model=InspectionResponse)
async def inspect_sample_by_name(
    filename: str = FPath(...),
    conf_threshold: Optional[float] = Query(None)
):
    """Directly runs inference on a preloaded dataset sample image."""
    file_path = os.path.join("dataset", "test", "images", filename)
    if not os.path.exists(file_path):
        raise AppException(code="FILE_NOT_FOUND", message="Sample file not found.", status_code=status.HTTP_404_NOT_FOUND)
    
    with open(file_path, "rb") as f:
        img_bytes = f.read()

    response = inference_service.predict_image(
        image_bytes=img_bytes,
        filename=filename,
        conf_threshold=conf_threshold,
        return_annotated=True
    )
    inspection_repo.add(response)
    return response

@router.get("/metrics/summary")
async def get_metrics_summary():
    """Retrieves comprehensive session metrics for the operational dashboard."""
    stats = inspection_repo.get_session_stats()
    return {
        "success": True,
        "metrics": stats,
        "total_model_inferences": inference_service.total_inferences,
        "is_model_loaded": inference_service.is_loaded
    }

@router.get("/{inspection_id}", response_model=InspectionResponse)
async def get_inspection_by_id(
    inspection_id: str = FPath(..., description="Unique inspection UUID")
):
    """Retrieves full details including base64 visuals of a specific past inspection."""
    record = inspection_repo.get_by_id(inspection_id)
    if not record:
        raise AppException(
            code="INSPECTION_NOT_FOUND",
            message=f"No inspection found with ID '{inspection_id}'",
            status_code=status.HTTP_404_NOT_FOUND
        )
    return record
