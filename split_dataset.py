#!/usr/bin/env python3
"""
Splits collected street-cat photos 80% -> train, 20% -> val.

Result:
  <DATASET>/train/<CLASS_NAME>/...
  <DATASET>/val/<CLASS_NAME>/...

Safe to run many times: each photo is assigned to train or val by its file name,
so the same photo always goes to the same side and is never copied twice.

Run: python split_dataset.py
     python split_dataset.py --move      # move files instead of copying
"""
import argparse, hashlib, os, shutil

# ---- change these 3 lines to your paths ----
SOURCE = r"C:\Users\mariam\Desktop\cats_breed\street_cats\images" # where the bot saved photos
DATASET = r"C:\Users\mariam\Desktop\cats_breed"                        # your breed dataset
CLASS_NAME = "mixed_street_cat"                                        # class folder name
# --------------------------------------------

TRAIN_RATIO = 0.8
EXTS = (".jpg", ".jpeg", ".png")

def goes_to_train(filename):
    # stable "random" number from 0 to 1 based on the file name
    h = int(hashlib.md5(filename.encode()).hexdigest(), 16) % 10000 / 10000
    return h < TRAIN_RATIO

def main(move):
    train_dir = os.path.join(DATASET, "train", CLASS_NAME)
    val_dir = os.path.join(DATASET, "val", CLASS_NAME)
    os.makedirs(train_dir, exist_ok=True)
    os.makedirs(val_dir, exist_ok=True)

    n_train = n_val = skipped = 0
    for name in os.listdir(SOURCE):
        if not name.lower().endswith(EXTS):
            continue
        dest_dir = train_dir if goes_to_train(name) else val_dir
        dest = os.path.join(dest_dir, name)
        if os.path.exists(dest):
            skipped += 1
            continue
        src = os.path.join(SOURCE, name)
        (shutil.move if move else shutil.copy2)(src, dest)
        if dest_dir == train_dir:
            n_train += 1
        else:
            n_val += 1

    print(f"train: +{n_train}  val: +{n_val}  already there: {skipped}")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--move", action="store_true", help="move files instead of copying")
    main(ap.parse_args().move)