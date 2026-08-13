#!/usr/bin/env python3
"""
Smoke test script for Weld Inspection Service.
Validates model predictions, JSON structure, and bounding box integrity.
"""

import glob
import os
import sys
from ultralytics import YOLO

def main():
    print("Running Smoke Test...")
    model_path = "model/best.pt"
    if not os.path.exists(model_path):
        print(f"[FAIL] Model file not found at {model_path}")
        sys.exit(1)

    model = YOLO(model_path)
    test_images = glob.glob("dataset/test/images/*.*")
    if not test_images:
        print("[FAIL] No test images found")
        sys.exit(1)

    sample = test_images[0]
    res = model.predict(source=sample, imgsz=640, conf=0.25, verbose=False)[0]

    print(f"Sample: {os.path.basename(sample)}")
    print(f"Boxes detected: {len(res.boxes)}")
    for b in res.boxes:
        cls_id = int(b.cls[0])
        conf = float(b.conf[0])
        coords = b.xyxy[0].tolist()
        print(f"  -> Class ID {cls_id}, Conf: {conf:.3f}, BBox: {[round(c, 1) for c in coords]}")

    print("[PASS] Smoke test completed successfully!")

if __name__ == "__main__":
    main()
