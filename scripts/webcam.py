import cv2 
from ultralytics import YOLO 
model = YOLO(r"weld_detection_project\weld_yolo_training-3\weights\best.pt") 
video = cv2.VideoCapture(0) 

while True: 
    success, frame = video.read() 
    if success == True: 
        results = model(frame) 
        for result in results: 
            boxes = result.boxes 
            for box in boxes: 
                x1, y1, x2, y2 = map(int, box.xyxy[0]) 
                confidence = float(box.conf[0]) 
                class_id = int(box.cls[0]) 
                class_name = model.names[class_id] 

                cv2.rectangle( 
                frame, 
                (x1, y1), 
                (x2, y2), 
                (0,255,0), 
                3 
                ) 
                label = f"{class_name} {confidence:.2f}" 

                cv2.putText( 
                frame, 
                label, 
                (x1, y1 - 10), 
                cv2.FONT_HERSHEY_SIMPLEX, 
                0.7, 
                (0,255,0), 
                2 
                ) 

        cv2.imshow("YOLO Weld Detection", frame) 
        key = cv2.waitKey(1) 
        if key == 113 or key == 81: 
                break 
    else: 
        print("Video Stopped") 
        break 

video.release() 
cv2.destroyAllWindows() 
