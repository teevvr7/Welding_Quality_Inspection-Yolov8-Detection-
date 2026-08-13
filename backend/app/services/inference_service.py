import time
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple, Any
import numpy as np
from ultralytics import YOLO

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.core.exceptions import ModelNotLoadedException, InferenceException
from backend.app.schemas.prediction import (
    BBox,
    Detection,
    ImageDimensions,
    InspectionPrediction,
    InspectionResponse,
)
from backend.app.utils.image import (
    decode_image_bytes,
    decode_base64_image,
    encode_image_to_base64,
    create_thumbnail_base64,
    draw_industrial_annotations,
)

class InferenceService:
    _instance: Optional["InferenceService"] = None

    def __init__(self):
        self.model: Optional[YOLO] = None
        self.model_path: Optional[str] = None
        self.is_loaded: bool = False
        self.load_duration_ms: float = 0.0
        self.total_inferences: int = 0
        self.total_inference_time_ms: float = 0.0

    @classmethod
    def get_instance(cls) -> "InferenceService":
        if cls._instance is None:
            cls._instance = InferenceService()
        return cls._instance

    def load_model(self) -> bool:
        """Loads YOLO model once into memory and performs warm-up inference."""
        model_file = settings.resolve_model_file()
        logger.info(f"Loading YOLO weld model from: {model_file}")

        if not model_file.exists():
            logger.error(f"Model weight file not found at {model_file}")
            self.is_loaded = False
            return False

        t0 = time.perf_counter()
        try:
            self.model = YOLO(str(model_file))
            self.model_path = str(model_file)
            self.load_duration_ms = (time.perf_counter() - t0) * 1000
            self.is_loaded = True
            logger.info(
                f"YOLO Model loaded successfully in {self.load_duration_ms:.2f}ms. "
                f"Task: {self.model.task}, Raw names: {self.model.names}"
            )

            # Warmup inference to eliminate cold-start lag on first user request
            dummy = np.zeros((settings.image_size, settings.image_size, 3), dtype=np.uint8)
            self.model.predict(
                source=dummy,
                imgsz=settings.image_size,
                conf=settings.confidence_threshold,
                device=settings.device,
                verbose=False
            )
            logger.info("YOLO Model warm-up inference completed.")
            return True
        except Exception as e:
            logger.error(f"Failed to initialize YOLO model: {e}", exc_info=True)
            self.is_loaded = False
            return False

    def predict_image(
        self,
        image_bytes: bytes,
        filename: Optional[str] = None,
        conf_threshold: Optional[float] = None,
        iou_threshold: Optional[float] = None,
        return_annotated: bool = True
    ) -> InspectionResponse:
        """
        Executes end-to-end weld quality inspection on an uploaded image.
        Returns structured detection coordinates, business evaluation, and annotated visual.
        """
        if not self.is_loaded or self.model is None:
            raise ModelNotLoadedException()

        start_total = time.perf_counter()
        conf = conf_threshold if conf_threshold is not None else settings.confidence_threshold
        iou = iou_threshold if iou_threshold is not None else settings.iou_threshold

        # 1. Decode image to BGR numpy array
        try:
            image_bgr = decode_image_bytes(image_bytes)
        except Exception as e:
            raise InferenceException(f"Image decode failed: {str(e)}")

        h, w, c = image_bgr.shape
        dimensions = ImageDimensions(width=w, height=h, channels=c)

        # 2. Run YOLO inference
        start_inf = time.perf_counter()
        try:
            # Ultralytics handles BGR arrays natively
            results = self.model.predict(
                source=image_bgr,
                imgsz=settings.image_size,
                conf=conf,
                iou=iou,
                device=settings.device,
                verbose=False
            )
        except Exception as e:
            logger.error(f"YOLO inference error: {e}", exc_info=True)
            raise InferenceException(f"Model prediction failed: {str(e)}")
            
        inf_duration_ms = (time.perf_counter() - start_inf) * 1000
        self.total_inferences += 1
        self.total_inference_time_ms += inf_duration_ms

        # 3. Parse detections using centralized mapping
        detections: List[Detection] = []
        raw_det_dicts: List[dict] = []
        defect_count = 0
        good_count = 0

        r = results[0]
        if len(r.boxes) > 0:
            for box in r.boxes:
                cls_id = int(box.cls[0])
                score = float(box.conf[0])
                coords = box.xyxy[0].cpu().numpy().tolist()
                x1, y1, x2, y2 = coords[0], coords[1], coords[2], coords[3]

                # Map using centralized configuration (0 -> DEFECT, 1 -> GOOD)
                cls_name = settings.class_mapping.get(cls_id, f"CLASS_{cls_id}").upper()
                desc = settings.class_descriptions.get(cls_id, "")

                if cls_name == "DEFECT" or cls_id == 0:
                    defect_count += 1
                else:
                    good_count += 1

                det_obj = Detection(
                    class_id=cls_id,
                    class_name=cls_name,
                    confidence=round(score, 4),
                    bbox=BBox(
                        x1=round(x1, 2),
                        y1=round(y1, 2),
                        x2=round(x2, 2),
                        y2=round(y2, 2)
                    ),
                    description=desc
                )
                detections.append(det_obj)
                raw_det_dicts.append({
                    "class_id": cls_id,
                    "class_name": cls_name,
                    "confidence": score,
                    "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2}
                })

        # 4. Conservative business logic determination
        total_detections = len(detections)
        if total_detections == 0:
            overall_status = settings.no_detection_status  # "NO_DETECTION"
            primary_confidence = 0.0
            summary = "No weld bead or defect features identified above confidence threshold."
        elif defect_count > 0:
            # Conservative manufacturing rule: Any defect flags entire sample as DEFECT
            overall_status = "DEFECT"
            # Primary confidence is highest defect confidence
            defect_confs = [d.confidence for d in detections if d.class_name == "DEFECT"]
            primary_confidence = max(defect_confs) if defect_confs else detections[0].confidence
            summary = f"DEFECT DETECTED: Found {defect_count} defective region(s) out of {total_detections} inspected weld area(s)."
        else:
            overall_status = "GOOD"
            good_confs = [d.confidence for d in detections if d.class_name == "GOOD"]
            primary_confidence = max(good_confs) if good_confs else detections[0].confidence
            summary = f"PASSED QUALITY CHECK: All {good_count} detected weld region(s) meet good weld specifications."

        # 5. Visual Annotations and Thumbnails
        annotated_base64 = None
        thumbnail_base64 = None
        if return_annotated:
            annotated_img = draw_industrial_annotations(
                image_bgr, raw_det_dicts, settings.class_mapping
            )
            annotated_base64 = encode_image_to_base64(annotated_img, quality=88)
            thumbnail_base64 = create_thumbnail_base64(annotated_img, max_dim=240, quality=75)

        total_duration_ms = (time.perf_counter() - start_total) * 1000
        inspection_id = str(uuid.uuid4())
        timestamp_str = datetime.now(timezone.utc).isoformat()

        prediction = InspectionPrediction(
            overall_status=overall_status,
            confidence=round(primary_confidence, 4),
            defect_count=defect_count,
            good_count=good_count,
            total_detections=total_detections,
            detections=detections,
            summary=summary
        )

        logger.info(
            f"Inspection complete id={inspection_id[:8]} status={overall_status} "
            f"detections={total_detections} (defect={defect_count}, good={good_count}) "
            f"inf_ms={inf_duration_ms:.1f} total_ms={total_duration_ms:.1f}"
        )

        return InspectionResponse(
            success=True,
            inspection_id=inspection_id,
            timestamp=timestamp_str,
            filename=filename,
            prediction=prediction,
            inference_time_ms=round(inf_duration_ms, 2),
            total_processing_time_ms=round(total_duration_ms, 2),
            image_dimensions=dimensions,
            annotated_image_base64=annotated_base64,
            thumbnail_base64=thumbnail_base64
        )

    def predict_frame_fast(
        self,
        image_bgr: np.ndarray,
        conf_threshold: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Fast path for real-time video/webcam streaming via WebSocket.
        Minimizes JSON footprint and serialization overhead.
        """
        if not self.is_loaded or self.model is None:
            raise ModelNotLoadedException()

        conf = conf_threshold if conf_threshold is not None else settings.confidence_threshold
        t0 = time.perf_counter()

        results = self.model.predict(
            source=image_bgr,
            imgsz=settings.image_size,
            conf=conf,
            device=settings.device,
            verbose=False
        )
        inf_time_ms = (time.perf_counter() - t0) * 1000

        detections = []
        defect_count = 0
        good_count = 0

        r = results[0]
        for box in r.boxes:
            cls_id = int(box.cls[0])
            score = float(box.conf[0])
            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().tolist()
            cls_name = settings.class_mapping.get(cls_id, f"CLASS_{cls_id}").upper()

            if cls_name == "DEFECT" or cls_id == 0:
                defect_count += 1
            else:
                good_count += 1

            detections.append({
                "class_id": cls_id,
                "class_name": cls_name,
                "confidence": round(score, 3),
                "bbox": {
                    "x1": round(x1, 1),
                    "y1": round(y1, 1),
                    "x2": round(x2, 1),
                    "y2": round(y2, 1)
                }
            })

        if len(detections) == 0:
            overall_status = "NO_DETECTION"
            primary_conf = 0.0
        elif defect_count > 0:
            overall_status = "DEFECT"
            primary_conf = max(d["confidence"] for d in detections if d["class_name"] == "DEFECT")
        else:
            overall_status = "GOOD"
            primary_conf = max(d["confidence"] for d in detections if d["class_name"] == "GOOD")

        return {
            "overall_status": overall_status,
            "confidence": primary_conf,
            "defect_count": defect_count,
            "good_count": good_count,
            "detections": detections,
            "inference_time_ms": round(inf_time_ms, 1)
        }

inference_service = InferenceService.get_instance()
