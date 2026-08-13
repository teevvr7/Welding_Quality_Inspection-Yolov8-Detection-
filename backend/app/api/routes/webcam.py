import asyncio
import base64
import json
import time
from datetime import datetime, timezone
from typing import Optional
import cv2
import numpy as np
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from fastapi.responses import JSONResponse

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.schemas.prediction import FrameInferenceRequest, FrameInferenceResponse
from backend.app.services.inference_service import inference_service
from backend.app.utils.image import decode_base64_image, decode_image_bytes

router = APIRouter(tags=["Webcam / Live Stream"])

@router.websocket("/ws/inspection")
async def websocket_live_inspection(websocket: WebSocket):
    """
    High-performance WebSocket endpoint for live camera weld inspection.
    Implements clean disconnect handling, rate limiting, and backpressure protection.
    """
    await websocket.accept()
    logger.info(f"WebSocket client connected from {websocket.client.host if websocket.client else 'unknown'}")

    last_processed_time = 0.0
    min_interval = 1.0 / max(settings.webcam_inference_fps, 1)

    try:
        while True:
            try:
                message = await websocket.receive()
            except (WebSocketDisconnect, RuntimeError):
                # Clean disconnection
                break

            # Handle ASGI disconnect message type
            if message.get("type") == "websocket.disconnect":
                break

            if "text" in message:
                try:
                    payload = json.loads(message["text"])
                    frame_data = payload.get("frame")
                    conf_thresh = payload.get("conf_threshold", settings.confidence_threshold)
                    timestamp_sent = payload.get("timestamp", 0)

                    if not frame_data:
                        await websocket.send_json({"error": "No frame data provided"})
                        continue

                    # Rate limiter / frame throttle
                    now = time.time()
                    if (now - last_processed_time) < min_interval:
                        continue
                    last_processed_time = now

                    # Decode frame
                    frame_bgr = decode_base64_image(frame_data)
                    
                    # Optional resize if frame exceeds max width
                    h, w = frame_bgr.shape[:2]
                    if w > settings.webcam_frame_max_width:
                        scale = settings.webcam_frame_max_width / w
                        frame_bgr = cv2.resize(frame_bgr, (settings.webcam_frame_max_width, int(h * scale)))

                    # Run fast inference
                    result = inference_service.predict_frame_fast(
                        frame_bgr, conf_threshold=conf_thresh
                    )

                    result["success"] = True
                    result["timestamp_sent"] = timestamp_sent
                    result["timestamp_processed"] = datetime.now(timezone.utc).isoformat()
                    result["frame_dimensions"] = {"width": w, "height": h}

                    await websocket.send_json(result)

                except json.JSONDecodeError:
                    await websocket.send_json({"error": "Invalid JSON frame payload"})
                except Exception as e:
                    logger.warning(f"Live frame inference error: {e}")
                    await websocket.send_json({"error": str(e), "success": False})

            elif "bytes" in message:
                try:
                    frame_bytes = message["bytes"]
                    frame_bgr = decode_image_bytes(frame_bytes)
                    result = inference_service.predict_frame_fast(frame_bgr)
                    result["success"] = True
                    await websocket.send_json(result)
                except Exception as e:
                    await websocket.send_json({"error": str(e), "success": False})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.warning(f"WebSocket session ended: {e}")
    finally:
        logger.info("WebSocket live stream disconnected cleanly.")

@router.post("/inspection/frame", response_model=FrameInferenceResponse)
async def inspect_single_frame(request: FrameInferenceRequest):
    """HTTP fallback for single webcam frame inference."""
    try:
        frame_bgr = decode_base64_image(request.frame_base64)
        t0 = time.perf_counter()
        result = inference_service.predict_frame_fast(
            frame_bgr, conf_threshold=request.conf_threshold
        )
        latency = (time.perf_counter() - t0) * 1000
        fps = 1000.0 / latency if latency > 0 else 0

        return FrameInferenceResponse(
            success=True,
            overall_status=result["overall_status"],
            confidence=result["confidence"],
            detections=result["detections"],
            inference_time_ms=result["inference_time_ms"],
            fps=round(fps, 1),
            timestamp=datetime.now(timezone.utc).isoformat()
        )
    except Exception as e:
        logger.error(f"HTTP frame inference failed: {e}")
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"success": False, "error": str(e)}
        )
