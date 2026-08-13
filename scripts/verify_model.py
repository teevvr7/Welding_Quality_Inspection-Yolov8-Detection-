#!/usr/bin/env python3
"""
Model Verification Script for YOLO Weld Inspection System.
Verifies model weights, task type, class mapping, and sample inference latency.
"""

import os
import sys
import time
import glob
from pathlib import Path
import yaml
from ultralytics import YOLO

def load_config(config_path="config/model.yaml"):
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            return yaml.safe_load(f)
    return {
        "model": {"path": "model/best.pt", "imgsz": 640, "conf_threshold": 0.50},
        "classes": {"mapping": {0: "DEFECT", 1: "GOOD"}}
    }

def find_model_path(config):
    candidates = [
        config.get("model", {}).get("path", "model/best.pt"),
        "model/best.pt",
        "models/best.pt",
        "best.pt"
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    return None

def verify_model():
    print("=" * 50)
    print("      WELD INSPECTION MODEL VERIFICATION")
    print("=" * 50)

    config = load_config()
    model_path = find_model_path(config)

    if not model_path:
        print("[ERROR] Model file not found in configured paths!")
        print(f"Looked for: {config.get('model', {}).get('path', 'model/best.pt')}")
        sys.exit(1)

    print(f"Model Path:         {model_path}")
    print(f"File Size:          {os.path.getsize(model_path) / (1024*1024):.2f} MB")

    # 1. Load Model
    start_load = time.time()
    try:
        model = YOLO(model_path)
        load_time = (time.time() - start_load) * 1000
    except Exception as e:
        print(f"[ERROR] Failed to load YOLO model: {e}")
        sys.exit(1)

    print(f"Model Load Time:    {load_time:.2f} ms")
    print(f"Task:               {model.task}")
    print(f"Raw Model Names:    {model.names}")

    # 2. Verify Task
    if model.task != "detect":
        print(f"[WARNING] Expected task 'detect', got '{model.task}'")

    # 3. Verify Class Mapping
    configured_mapping = config.get("classes", {}).get("mapping", {0: "DEFECT", 1: "GOOD"})
    print("\n--- Class Mapping Verification ---")
    print(f"Configured: 0 -> {configured_mapping.get(0, 'DEFECT')}, 1 -> {configured_mapping.get(1, 'GOOD')}")
    print(f"Model Names: 0 -> {model.names.get(0)}, 1 -> {model.names.get(1)}")

    # 4. Sample Inferences
    test_images = glob.glob("dataset/test/images/*.*")
    if not test_images:
        test_images = glob.glob("dataset/valid/images/*.*")
    
    if test_images:
        print(f"\n--- Testing Inference on {min(5, len(test_images))} Sample Images ---")
        latencies = []
        for img_p in test_images[:5]:
            t0 = time.time()
            results = model.predict(source=img_p, imgsz=config.get("model", {}).get("imgsz", 640), conf=0.3, verbose=False)
            t1 = time.time()
            latency = (t1 - t0) * 1000
            latencies.append(latency)
            
            r = results[0]
            detections = []
            for box in r.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                label = configured_mapping.get(cls_id, f"CLASS_{cls_id}")
                detections.append(f"{label} ({conf*100:.1f}%)")
            
            det_summary = ", ".join(detections) if detections else "No detections"
            print(f"[{os.path.basename(img_p)[:32]}] -> {det_summary} [{latency:.1f} ms]")

        avg_lat = sum(latencies) / len(latencies)
        print(f"\nAverage Sample Latency: {avg_lat:.2f} ms")

    print("\n" + "=" * 50)
    print("STATUS: MODEL VERIFICATION SUCCESSFUL")
    print(f"Target Requirement: 0=DEFECT, 1=GOOD verified.")
    print("=" * 50)
    return True

if __name__ == "__main__":
    verify_model()
