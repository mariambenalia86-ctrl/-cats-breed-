import cv2
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
#import numpy as np
from ultralytics import YOLO

# 1. تحميل أسماء الفئات ونموذجنا المدرب
with open('class_names.txt', 'r') as f:
    class_names = [line.strip() for line in f.readlines()]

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

# 2. تحميل نموذج YOLOv8 لاكتشاف القطط (سيتم تحميله تلقائياً أول مرة)
print("Loading YOLO model...")
yolo_model = YOLO('yolov8n.pt') 

# 3. فتح الكاميرا
cap = cv2.VideoCapture(0)
if not cap.isOpened():
    print("Error: Could not open camera.")
    exit()

print("Camera opened. Press 'q' to quit.")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # استخدام YOLO للبحث عن القطط في الإطار
    # الفئة رقم 15 في YOLO تمثل "قطة" (Cat)
    results = yolo_model(frame, classes=[15], conf=0.5, verbose=False)

    for r in results:
        boxes = r.boxes
        for box in boxes:
            # إحداثيات المستطيل
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            
            # قص صورة القطة فقط لتمريرها لنموذج السلالات
            cat_img = frame[y1:y2, x1:x2]
            if cat_img.size == 0:
                continue
                
            rgb_cat = cv2.cvtColor(cat_img, cv2.COLOR_BGR2RGB)
            pil_cat = Image.fromarray(rgb_cat)
            input_tensor = transform(pil_cat).unsqueeze(0)

            # التنبؤ بالسلالة
            with torch.no_grad():
                outputs = model(input_tensor)
                probabilities = torch.softmax(outputs, dim=1)[0]
                confidence, predicted_idx = torch.max(probabilities, 0)

            predicted_class = class_names[predicted_idx.item()]
            conf_score = confidence.item() * 100

            # رسم المستطيل الأخضر حول القطة
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 3)
            
            # كتابة اسم السلالة فوق القطة
            text = f"{predicted_class}: {conf_score:.1f}%"
            cv2.putText(frame, text, (x1, y1 - 10), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2, cv2.LINE_AA)

    cv2.imshow("Cat Breed Detection", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()