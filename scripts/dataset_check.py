import os

train_labels_path = r"/content/drive/MyDrive/DATA_SCIENCE_TEEVAN/DEEP LEARNING/CHAPTER17-YOLO/TASK/Weld_Project/Weld_Project_Yolo/dataset/train/labels"

class_count = {
    0: 0,
    1: 0
}

for file in os.listdir(train_labels_path):
    file_path = os.path.join(train_labels_path, file)

    # Skip if it's not a file
    if not os.path.isfile(file_path):
        continue

    with open(file_path, 'r') as f:
        lines = f.readlines()

        for line in lines:
            parts = line.split()
            if not parts:
                continue  # Skip empty lines

            class_id = int(parts[0])

            # Only process if the class is 0 or 1, ignore class 2 (and any others)
            if class_id in [0, 1]:
                class_count[class_id] += 1

            print("GOOD Weld Count :", class_count[1])
            print("DEFECTIVE Weld Count :", class_count[0])