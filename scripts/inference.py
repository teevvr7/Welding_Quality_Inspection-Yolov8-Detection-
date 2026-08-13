from ultralytics import YOLO
import cv2

model = YOLO(r"weld_detection_project\weld_yolo_training-3\weights\best.pt")
image = cv2.imread(r"dataset\test\images\bad_weld_vid280_jpeg.rf.84ae852be0cfdf652d6c54a8ea04b4f9.jpg")
results = model(image)

for result in results:
  boxes = result.boxes

  for box in boxes:
      x1, y1, x2, y2 = map(int, box.xyxy[0])
      confidence = float(box.conf[0])
      class_id = int(box.cls[0])
      class_name = model.names[class_id]

      cv2.rectangle(
        image,
        (x1, y1),
        (x2, y2),
        (0,255,0),
        3
        )

      label = f"{class_name} {confidence:.2f}"

      cv2.putText(
      image,
      label,
      (x1, y1 - 10),
      cv2.FONT_HERSHEY_SIMPLEX,
      0.7,
      (0,255,0),
      2
      )

cv2.imshow("Weld Detection", image)
cv2.waitKey(0)
cv2.destroyAllWindows()
