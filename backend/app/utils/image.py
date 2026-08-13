import base64
import io
from typing import Tuple, List, Optional, Union
import cv2
import numpy as np
from PIL import Image

def decode_image_bytes(image_bytes: bytes) -> np.ndarray:
    """
    Decodes raw image bytes into a BGR numpy array using OpenCV.
    Falls back to Pillow if OpenCV fails.
    """
    if not image_bytes:
        raise ValueError("Image data is empty")
    
    np_arr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    
    if image is None:
        # Fallback to Pillow
        try:
            pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            # Convert RGB to BGR for OpenCV consistency
            image = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
        except Exception as e:
            raise ValueError(f"Could not decode image bytes: {e}")
            
    return image

def decode_base64_image(base64_str: str) -> np.ndarray:
    """Decodes a base64 encoded image string (with or without data URI prefix)."""
    if "," in base64_str:
        base64_str = base64_str.split(",", 1)[1]
    image_bytes = base64.b64decode(base64_str)
    return decode_image_bytes(image_bytes)

def encode_image_to_base64(image_bgr: np.ndarray, quality: int = 90, format: str = ".jpg") -> str:
    """Encodes a BGR numpy image to base64 JPEG string."""
    encode_params = [int(cv2.IMWRITE_JPEG_QUALITY), quality] if format == ".jpg" else []
    success, buffer = cv2.imencode(format, image_bgr, encode_params)
    if not success:
        raise ValueError("Failed to encode image to base64")
    return base64.b64encode(buffer).decode("utf-8")

def create_thumbnail_base64(image_bgr: np.ndarray, max_dim: int = 240, quality: int = 80) -> str:
    """Creates a lightweight thumbnail for dashboard/history listing."""
    h, w = image_bgr.shape[:2]
    scale = min(max_dim / max(h, 1), max_dim / max(w, 1), 1.0)
    new_w = max(int(w * scale), 1)
    new_h = max(int(h * scale), 1)
    thumb = cv2.resize(image_bgr, (new_w, new_h), interpolation=cv2.INTER_AREA)
    return encode_image_to_base64(thumb, quality=quality)

def draw_industrial_annotations(
    image_bgr: np.ndarray,
    detections: List[dict],
    class_mapping: Optional[dict] = None
) -> np.ndarray:
    """
    Renders high-visibility industrial bounding boxes and metadata tags onto the image.
    Uses crisp geometric aesthetics suitable for manufacturing QC inspection.
    """
    annotated = image_bgr.copy()
    h, w = annotated.shape[:2]
    
    # Scale line thickness and fonts based on image dimensions
    base_dim = max(h, w)
    line_thickness = max(2, int(round(base_dim / 300)))
    font_scale = max(0.5, base_dim / 900.0)
    font_thickness = max(1, int(round(line_thickness / 2)))

    # Color palette (BGR format for OpenCV)
    # Red for DEFECT: (40, 40, 235)
    # Green for GOOD: (50, 195, 40)
    # Neutral: (180, 180, 180)
    COLOR_DEFECT = (35, 35, 235)
    COLOR_GOOD = (45, 195, 40)
    COLOR_TEXT = (255, 255, 255)

    for idx, det in enumerate(detections):
        cls_id = det.get("class_id", 0)
        cls_name = det.get("class_name", "UNKNOWN").upper()
        conf = det.get("confidence", 0.0)
        bbox = det.get("bbox", {})
        
        x1 = int(round(bbox.get("x1", 0)))
        y1 = int(round(bbox.get("y1", 0)))
        x2 = int(round(bbox.get("x2", 0)))
        y2 = int(round(bbox.get("y2", 0)))

        # Clamp to image bounds
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(w - 1, x2), min(h - 1, y2)

        is_defect = (cls_id == 0) or ("DEFECT" in cls_name)
        box_color = COLOR_DEFECT if is_defect else COLOR_GOOD

        # 1. Main Bounding Rectangle
        cv2.rectangle(annotated, (x1, y1), (x2, y2), box_color, line_thickness, cv2.LINE_AA)

        # 2. Corner brackets for precision industrial look
        corner_len = max(12, int(min(x2 - x1, y2 - y1) * 0.15))
        bracket_thick = line_thickness + 2
        # Top-Left
        cv2.line(annotated, (x1, y1), (x1 + corner_len, y1), box_color, bracket_thick, cv2.LINE_AA)
        cv2.line(annotated, (x1, y1), (x1, y1 + corner_len), box_color, bracket_thick, cv2.LINE_AA)
        # Top-Right
        cv2.line(annotated, (x2, y1), (x2 - corner_len, y1), box_color, bracket_thick, cv2.LINE_AA)
        cv2.line(annotated, (x2, y1), (x2, y1 + corner_len), box_color, bracket_thick, cv2.LINE_AA)
        # Bottom-Left
        cv2.line(annotated, (x1, y2), (x1 + corner_len, y2), box_color, bracket_thick, cv2.LINE_AA)
        cv2.line(annotated, (x1, y2), (x1, y2 - corner_len), box_color, bracket_thick, cv2.LINE_AA)
        # Bottom-Right
        cv2.line(annotated, (x2, y2), (x2 - corner_len, y2), box_color, bracket_thick, cv2.LINE_AA)
        cv2.line(annotated, (x2, y2), (x2, y2 - corner_len), box_color, bracket_thick, cv2.LINE_AA)

        # 3. Label text & background badge
        label_text = f"#{idx+1} {cls_name} {conf * 100:.1f}%"
        (text_w, text_h), baseline = cv2.getTextSize(
            label_text, cv2.FONT_HERSHEY_DUPLEX, font_scale, font_thickness
        )

        badge_y1 = max(0, y1 - text_h - 10)
        badge_y2 = y1
        badge_x1 = x1
        badge_x2 = x1 + text_w + 14

        # If badge goes above the image, put it inside the top of the box
        if badge_y1 == 0 and y1 < text_h + 10:
            badge_y1 = y1
            badge_y2 = y1 + text_h + 10

        # Draw filled solid badge
        cv2.rectangle(
            annotated,
            (badge_x1, badge_y1),
            (badge_x2, badge_y2),
            box_color,
            -1
        )

        # Draw white text centered in badge
        cv2.putText(
            annotated,
            label_text,
            (badge_x1 + 6, badge_y2 - baseline - 2),
            cv2.FONT_HERSHEY_DUPLEX,
            font_scale,
            COLOR_TEXT,
            font_thickness,
            cv2.LINE_AA
        )

    return annotated
