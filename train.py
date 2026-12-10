import copy
from pathlib import Path

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, models, transforms

DATA_DIR = Path(__file__).parent      # folder that contains train/ and val/
EPOCHS = 12
BATCH_SIZE = 32
LR = 3e-4

# Same normalization as predict.py and the camera scripts
NORM = transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])

train_tf = transforms.Compose([
    transforms.RandomResizedCrop(224, scale=(0.7, 1.0)),
    transforms.RandomHorizontalFlip(),
    transforms.ColorJitter(0.2, 0.2, 0.2),
    transforms.ToTensor(),
    NORM,
])
val_tf = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    NORM,
])


def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("Device:", device)

    train_ds = datasets.ImageFolder(DATA_DIR / "train", train_tf)
    val_ds = datasets.ImageFolder(DATA_DIR / "val", val_tf)
    assert train_ds.classes == val_ds.classes, "train and val folders do not match!"
    class_names = train_ds.classes
    print("Classes:", class_names)

    train_dl = DataLoader(train_ds, batch_size=BATCH_SIZE, shuffle=True, num_workers=0)
    val_dl = DataLoader(val_ds, batch_size=BATCH_SIZE, shuffle=False, num_workers=0)

    # mixed_street_cat has fewer photos, so give it a higher weight in the loss
    counts = torch.bincount(torch.tensor(train_ds.targets), minlength=len(class_names)).float()
    weights = (counts.sum() / (len(class_names) * counts)).to(device)
    criterion = nn.CrossEntropyLoss(weight=weights)

    model = models.resnet18(weights=models.ResNet18_Weights.IMAGENET1K_V1)
    model.fc = nn.Linear(model.fc.in_features, len(class_names))
    model = model.to(device)

    optimizer = torch.optim.AdamW(model.parameters(), lr=LR)
    scheduler = torch.optim.lr_scheduler.StepLR(optimizer, step_size=5, gamma=0.3)

    best_acc, best_state = 0.0, None
    for epoch in range(1, EPOCHS + 1):
        model.train()
        total_loss, correct, seen = 0.0, 0, 0
        for x, y in train_dl:
            x, y = x.to(device), y.to(device)
            optimizer.zero_grad()
            out = model(x)
            loss = criterion(out, y)
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * x.size(0)
            correct += (out.argmax(1) == y).sum().item()
            seen += x.size(0)
        scheduler.step()
        train_acc = correct / seen * 100

        model.eval()
        v_correct, v_seen = 0, 0
        per_class = torch.zeros(len(class_names))
        per_total = torch.zeros(len(class_names))
        with torch.no_grad():
            for x, y in val_dl:
                x, y = x.to(device), y.to(device)
                pred = model(x).argmax(1)
                v_correct += (pred == y).sum().item()
                v_seen += x.size(0)
                for t, p in zip(y.cpu(), pred.cpu()):
                    per_total[t] += 1
                    per_class[t] += int(t == p)
        val_acc = v_correct / v_seen * 100
        street_acc = per_class[-1] / per_total[-1] * 100

        print(f"Epoch {epoch:2d}/{EPOCHS} | loss {total_loss/seen:.3f} | "
              f"train acc {train_acc:.1f}% | val acc {val_acc:.1f}% | "
              f"{class_names[-1]} val acc {street_acc:.0f}%")

        if val_acc > best_acc:
            best_acc = val_acc
            best_state = copy.deepcopy(model.state_dict())

    torch.save(best_state, DATA_DIR / "cat_breed_model.pth")
    (DATA_DIR / "class_names.txt").write_text("\n".join(class_names), encoding="utf-8")
    print(f"\nDone. Best val accuracy: {best_acc:.1f}%")
    print("Saved cat_breed_model.pth and class_names.txt (13 classes).")


if __name__ == "__main__":
    main()