import hashlib
from pathlib import Path

DATASET = Path(r"C:\Users\mariam\Desktop\cats_breed")
EXTS = {".jpg", ".jpeg", ".png"}

def files_in(split):
    result = {}
    for folder in sorted((DATASET / split).iterdir()):
        if folder.is_dir():
            result[folder.name] = [f for f in folder.iterdir() if f.suffix.lower() in EXTS]
    return result

def file_hash(path):
    return hashlib.md5(path.read_bytes()).hexdigest()

train = files_in("train")
val = files_in("val")

print("Folders in train:", len(train), "| Folders in val:", len(val))
print("Only in train:", set(train) - set(val))
print("Only in val:", set(val) - set(train))

print("\nClass                 train   val")
for name in sorted(set(train) | set(val)):
    print(f"{name:<20} {len(train.get(name, [])):>6} {len(val.get(name, [])):>5}")

# Same image in both train and val (identical content, even if the name differs)
train_hashes = {file_hash(f): f for files in train.values() for f in files}
dupes = []
for files in val.values():
    for f in files:
        h = file_hash(f)
        if h in train_hashes:
            dupes.append((f, train_hashes[h]))

print(f"\nImages found in BOTH train and val: {len(dupes)}")
for v, t in dupes[:20]:
    print("  val:", v, "\n  train:", t)