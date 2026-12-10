import random
import shutil
from pathlib import Path

SOURCE = Path(r"C:\Users\mariam\Desktop\dataset\images")
DEST = Path(r"C:\Users\mariam\Desktop\dataset")
VAL_RATIO = 0.2
SEED = 42

CAT_BREEDS = {
    "Abyssinian", "Bengal", "Birman", "Bombay", "British_Shorthair",
    "Egyptian_Mau", "Maine_Coon", "Persian", "Ragdoll",
    "Russian_Blue", "Siamese", "Sphynx","mixed_street_cat",
}

def breed_of(filename):
    return filename.rsplit("_", 1)[0]

def main():
    random.seed(SEED)
    by_breed = {}
    for f in SOURCE.glob("*.jpg"):
        breed = breed_of(f.name)
        if breed in CAT_BREEDS:
            by_breed.setdefault(breed, []).append(f)

    if not by_breed:
        print("ما لقيت حتى صورة قط. تأكد من مسار SOURCE.")
        return

    total = 0
    for breed, files in sorted(by_breed.items()):
        random.shuffle(files)
        n_val = int(len(files) * VAL_RATIO)
        splits = {"val": files[:n_val], "train": files[n_val:]}
        for split, items in splits.items():
            out_dir = DEST / split / breed
            out_dir.mkdir(parents=True, exist_ok=True)
            for f in items:
                shutil.copy2(f, out_dir / f.name)
        total += len(files)
        print(f"{breed}: {len(files) - n_val} train / {n_val} val")

    print(f"المجموع: {total} صورة، {len(by_breed)} سلالة")

if __name__ == "__main__":
    main()