#!/usr/bin/env python3
"""
Benchmarking Script for Weld YOLO Inspection Model.
Measures cold load, warm inference latency, P50, P95, P99, and inference throughput (FPS).
"""

import os
import sys
import time
import glob
import numpy as np
import yaml
from ultralytics import YOLO

def load_config():
    config_path = "config/model.yaml"
    if os.path.exists(config_path):
        with open(config_path, "r") as f:
            return yaml.safe_load(f)
    return {"model": {"path": "model/best.pt", "imgsz": 640, "conf_threshold": 0.50}}

def run_benchmark(num_warmup=5, num_iterations=50):
    print("=" * 60)
    print("       WELD YOLO MODEL INFERENCE BENCHMARK")
    print("=" * 60)

    config = load_config()
    model_path = config.get("model", {}).get("path", "model/best.pt")
    if not os.path.exists(model_path):
        if os.path.exists("model/best.pt"):
            model_path = "model/best.pt"
        elif os.path.exists("models/best.pt"):
            model_path = "models/best.pt"

    imgsz = config.get("model", {}).get("imgsz", 640)
    conf_thresh = config.get("model", {}).get("conf_threshold", 0.50)

    print(f"Model Path:         {model_path}")
    print(f"Image Resolution:   {imgsz}x{imgsz}")
    print(f"Confidence Thresh:  {conf_thresh}")
    print(f"Warmup Iterations:  {num_warmup}")
    print(f"Test Iterations:    {num_iterations}")
    print("-" * 60)

    # 1. Cold Load Timing
    t0 = time.perf_counter()
    model = YOLO(model_path)
    cold_load_time = (time.perf_counter() - t0) * 1000
    print(f"Cold Model Load Time:      {cold_load_time:.2f} ms")

    # Pick sample test image or create synthetic frame
    test_images = glob.glob("dataset/test/images/*.*")
    if test_images:
        sample_img = test_images[0]
        print(f"Using Sample Test Image:   {os.path.basename(sample_img)}")
    else:
        sample_img = np.random.randint(0, 255, (imgsz, imgsz, 3), dtype=np.uint8)
        print("Using Synthetic 640x640 Test Array")

    # 2. Warmup
    print("Executing warmup runs...")
    for _ in range(num_warmup):
        _ = model.predict(source=sample_img, imgsz=imgsz, conf=conf_thresh, verbose=False)

    # 3. Timed Benchmark Iterations
    print(f"Running {num_iterations} benchmark iterations...")
    latencies = []
    for i in range(num_iterations):
        start = time.perf_counter()
        _ = model.predict(source=sample_img, imgsz=imgsz, conf=conf_thresh, verbose=False)
        dur_ms = (time.perf_counter() - start) * 1000
        latencies.append(dur_ms)

    latencies = np.array(latencies)
    mean_lat = np.mean(latencies)
    std_lat = np.std(latencies)
    min_lat = np.min(latencies)
    max_lat = np.max(latencies)
    p50 = np.percentile(latencies, 50)
    p90 = np.percentile(latencies, 90)
    p95 = np.percentile(latencies, 95)
    p99 = np.percentile(latencies, 99)
    throughput_fps = 1000.0 / mean_lat if mean_lat > 0 else 0

    print("\n" + "=" * 60)
    print("BENCHMARK RESULTS")
    print("=" * 60)
    print(f"Mean Latency:              {mean_lat:.2f} ms (+/- {std_lat:.2f} ms)")
    print(f"Min / Max Latency:         {min_lat:.2f} ms / {max_lat:.2f} ms")
    print(f"Median (P50):              {p50:.2f} ms")
    print(f"90th Percentile (P90):     {p90:.2f} ms")
    print(f"95th Percentile (P95):     {p95:.2f} ms")
    print(f"99th Percentile (P99):     {p99:.2f} ms")
    print(f"Inference Throughput:      {throughput_fps:.2f} FPS")
    target_ms = config.get("inference", {}).get("benchmark_target_latency_ms", 200.0)
    print(f"Target Latency (<{target_ms}ms): {'MET [PASS]' if mean_lat < target_ms else 'EXCEEDED (CPU)'}")
    print("=" * 60)

    return {
        "mean_ms": float(mean_lat),
        "p50_ms": float(p50),
        "p95_ms": float(p95),
        "p99_ms": float(p99),
        "throughput_fps": float(throughput_fps),
        "cold_load_ms": float(cold_load_time)
    }

if __name__ == "__main__":
    run_benchmark()
