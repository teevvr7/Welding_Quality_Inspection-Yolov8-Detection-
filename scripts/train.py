from ultralytics import YOLO

model = YOLO("yolov8n.pt")
model.train(
data=r"Weld_Project_Yolo/dataset/data.yaml",
epochs=50,
imgsz=640,
batch=8,
device=0,
project="Weld_Project_Yolo/weld_detection_project",
name="weld_yolo_training"
)
