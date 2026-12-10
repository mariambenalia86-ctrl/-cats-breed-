import hashlib, random, shutil
from pathlib import Path

DATASET = Path(r"C:\Users\mariam\Desktop\cats_breed")
EXTS = {".jpg", ".jpeg", ".png"}
random.seed(42)

def imgs(folder):
    return [f for f in folder.iterdir() if f.suffix.lower() in EXTS]

def h(p):
    return hashlib.md5(p.read_bytes()).hexdigest()

# 1) Delete from val every image that also exists in train
train_hashes = {h(f) for c in (DATASET / "train").iterdir() if c.is_dir() for f in imgs(c)}
removed = 0
for c in (DATASET / "val").iterdir():
    if c.is_dir():
        for f in imgs(c):
            if h(f) in train_hashes:
                f.unlink()
                removed += 1
print("Deleted duplicates from val:", removed)

# 2) Give mixed_street_cat a real val set by MOVING 20% from train
src = DATASET / "train" / "mixed_street_cat"
dst = DATASET / "val" / "mixed_street_cat"
if len(imgs(dst)) == 0:
    files = imgs(src)
    random.shuffle(files)
    n_val = round(len(files) * 0.2)
    for f in files[:n_val]:
        shutil.move(str(f), dst / f.name)
    print(f"Moved {n_val} photos from train to val for mixed_street_cat")
else:
    print("val/mixed_street_cat is not empty, skipped the move.")
