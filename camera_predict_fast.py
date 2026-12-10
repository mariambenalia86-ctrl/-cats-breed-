import cv2
import time
import threading
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
from ultralytics import YOLO

torch.set_num_threads(4)

with open('class_names.txt', 'r') as f:
    class_names = [line.strip() for line in f.readlines() if line.strip()]

model = models.resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, len(class_names))
model.load_state_dict(torch.load('cat_breed_model.pth', map_location='cpu'))
model.eval()

transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

yolo_model = YOLO('yolov8n.pt')

# shared data between the video loop and the AI thread
lock = threading.Lock()
latest_frame = None
last_results = []
running = True


def ai_worker():
    global last_results
    while running:
        with lock:
            frame = None if latest_frame is None else latest_frame.copy()
        if frame is None:
            time.sleep(0.01)
            continue

        new_results = []
        res = yolo_model(frame, classes=[15], conf=0.5, imgsz=320, verbose=False)
        for r in res:
            for box in r.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                x1, y1 = max(0, x1), max(0, y1)
                cat_img = frame[y1:y2, x1:x2]
                if cat_img.size == 0:
                    continue
                rgb = cv2.cvtColor(cat_img, cv2.COLOR_BGR2RGB)
                tensor = transform(Image.fromarray(rgb)).unsqueeze(0)
                with torch.inference_mode():
                    probs = torch.softmax(model(tensor), dim=1)[0]
                    conf, idx = torch.max(probs, 0)
                name = class_names[idx.item()]
                score = conf.item() * 100
                if score < 50:
                    name = "Unknown"
                new_results.append((x1, y1, x2, y2, f"{name}: {score:.1f}%"))

        with lock:
            last_results = new_results


cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)   # faster camera backend on Windows
cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
if not cap.isOpened():
    print("Error: Could not open camera.")
    exit()

threading.Thread(target=ai_worker, daemon=True).start()
print("Camera opened. Press 'q' to quit.")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    with lock:
        latest_frame = frame
        results = list(last_results)

    for (x1, y1, x2, y2, text) in results:
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 3)
        cv2.putText(frame, text, (x1, max(25, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2, cv2.LINE_AA)

    cv2.imshow("Cat Breed Detection", frame)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

running = False
cap.release()
cv2.destroyAllWindows()