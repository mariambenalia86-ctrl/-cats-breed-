import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
import sys

# 1. تحميل أسماء الفئات
with open('class_names.txt', 'r') as f:
    class_names = [line.strip() for line in f.readlines()]
print("Classes:", class_names)

# 2. إعادة بناء النموذج بنفس البنية
model = models.resnet18(weights=None)
model.fc = nn.Linear(model.fc.in_features, len(class_names))
model.load_state_dict(torch.load('cat_breed_model.pth', map_location='cpu'))
model.eval()

# 3. تحويل الصورة (نفس تحويلات التدريب، بدون RandomHorizontalFlip)
transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),  # <-- added line
])

# 4. قراءة مسار الصورة من سطر الأوامر
if len(sys.argv) < 2:
    print("Usage: python predict.py <image_path>")
    sys.exit(1)

img_path = sys.argv[1]
img = Image.open(img_path).convert('RGB')
input_tensor = transform(img).unsqueeze(0)

# 5. التنبؤ
with torch.no_grad():
    outputs = model(input_tensor)
    probabilities = torch.softmax(outputs, dim=1)[0]
    
for i, (name, prob) in enumerate(zip(class_names, probabilities)):
    print(f"{name}: {prob.item()*100:.2f}%")

predicted = class_names[probabilities.argmax().item()]
print(f"\nPrediction: {predicted}")