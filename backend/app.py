from io import BytesIO
from pathlib import Path

import torch
import torch.nn as nn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from torchvision import models, transforms
from ultralytics import YOLO
import torch
torch.set_num_threads(4)
BASE_DIR = Path(__file__).resolve().parent
CAT_CLASS_ID = 15      # COCO class index for "cat"
DETECT_CONF = 0.5      # minimum confidence for the cat detector

with open(BASE_DIR / "class_names.txt", "r", encoding="utf-8") as f:
    class_names = [line.strip() for line in f if line.strip()]

breed_model = models.resnet18(weights=None)
breed_model.fc = nn.Linear(breed_model.fc.in_features, len(class_names))
breed_model.load_state_dict(
    torch.load(BASE_DIR / "cat_breed_model.pth", map_location="cpu")
)
breed_model.eval()

transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

yolo_model = YOLO(str(BASE_DIR / "yolov8n.pt"))

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def classify_crop(crop: Image.Image) -> tuple[str, float]:
    tensor = transform(crop).unsqueeze(0)
    with torch.no_grad():
        probs = torch.softmax(breed_model(tensor), dim=1)[0]
        confidence, idx = torch.max(probs, 0)
    return class_names[idx.item()], round(confidence.item(), 4)


def read_image(data: bytes) -> Image.Image:
    try:
        return Image.open(BytesIO(data)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="The file is not a valid image.")


@app.get("/breeds")
def get_breeds():
    return [{"id": i + 1, "name": name} for i, name in enumerate(class_names)]


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    pil_img = read_image(await image.read())

    results = yolo_model(pil_img, classes=[CAT_CLASS_ID], conf=DETECT_CONF, verbose=False)
    boxes = results[0].boxes
    if boxes is None or len(boxes) == 0:
        raise HTTPException(
            status_code=400,
            detail="No cat was found in this photo. Please try a clearer photo.",
        )

    best_idx = int(boxes.conf.argmax())
    x1, y1, x2, y2 = (int(v) for v in boxes.xyxy[best_idx].tolist())
    cat_img = pil_img.crop((x1, y1, x2, y2))
    if cat_img.width == 0 or cat_img.height == 0:
        raise HTTPException(
            status_code=400,
            detail="The cat in this photo is too small to identify. Please try a closer photo.",
        )

    breed, confidence = classify_crop(cat_img)
    return {"breed": breed, "confidence": confidence}


@app.post("/detect")
async def detect(image: UploadFile = File(...)):
    pil_img = read_image(await image.read())
    width, height = pil_img.size

    results = yolo_model(pil_img, classes=[CAT_CLASS_ID], conf=DETECT_CONF, verbose=False)
    boxes = results[0].boxes
    detections = []

    if boxes is not None and len(boxes) > 0:
        for box in boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            crop = pil_img.crop((int(x1), int(y1), int(x2), int(y2)))
            if crop.width == 0 or crop.height == 0:
                continue
            breed, confidence = classify_crop(crop)
            detections.append({
                # Box as fractions of the frame (0 to 1), so the page can scale it
                "box": [x1 / width, y1 / height, x2 / width, y2 / height],
                "breed": breed,
                "confidence": confidence,
            })

    return {"detections": detections}
