#!/usr/bin/env python3
"""
Street Cat Collector Bot
Collects photos of street / mixed-breed (domestic shorthair-type) cats.

Sources : Wikimedia Commons (license + author recorded), Reddit public JSON
Filter  : CLIP zero-shot (keeps street/mixed cats, drops purebred show cats & non-cats)
Dedupe  : perceptual hash
Output  : ./street_cats/images/*.jpg  +  ./street_cats/metadata.csv

Install : pip install requests pillow imagehash torch transformers
Run     : python street_cat_collector.py --limit 100
          python street_cat_collector.py --limit 300 --no-filter --loop 6   # repeat every 6h
"""
import argparse, csv, hashlib, io, os, time
import requests
from PIL import Image
import imagehash

OUT = "street_cats"
IMG_DIR = os.path.join(OUT, "images")
META = os.path.join(OUT, "metadata.csv")
HEADERS = {"User-Agent": "StreetCatCollector/1.0 (personal research bot)"}

COMMONS_QUERIES = [
    "stray cat", "street cat", "feral cat", "alley cat", "domestic shorthair",
    "tabby cat street", "tuxedo cat street", "calico cat street", "ginger cat street",
    "mixed breed cat", "bengal domestic cross cat", "savannah cat hybrid",
]
SUBREDDITS = ["straycat", "CatsOnTheStreet", "StreetCats", "catsarealiens", "tuxedocats", "TortoiseshellCats"]

# ---------- optional CLIP filter ----------
class CatFilter:
    LABELS = [
        "a photo of a stray street cat",                    # keep
        "a photo of a mixed breed domestic cat",            # keep
        "a photo of a hybrid cat such as a bengal or savannah cross",  # keep
        "a photo of a purebred show cat in a studio",       # drop
        "a photo with no cat in it",                        # drop
    ]
    KEEP = {0, 1, 2}

    def __init__(self, threshold=0.55):
        import torch
        from transformers import CLIPModel, CLIPProcessor
        self.torch = torch
        self.model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").eval()
        self.proc = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        self.threshold = threshold

    def accept(self, img):
        inputs = self.proc(text=self.LABELS, images=img, return_tensors="pt", padding=True)
        with self.torch.no_grad():
            probs = self.model(**inputs).logits_per_image.softmax(dim=1)[0]
        return sum(probs[i].item() for i in self.KEEP) >= self.threshold

# ---------- sources ----------
def from_commons(query, per_query=40):
    r = requests.get("https://commons.wikimedia.org/w/api.php", headers=HEADERS, timeout=30, params={
        "action": "query", "format": "json", "generator": "search", "gsrsearch": query,
        "gsrnamespace": 6, "gsrlimit": per_query, "prop": "imageinfo",
        "iiprop": "url|mime|extmetadata", "iiurlwidth": 1024})
    for page in r.json().get("query", {}).get("pages", {}).values():
        info = (page.get("imageinfo") or [{}])[0]
        if info.get("mime") not in ("image/jpeg", "image/png"):
            continue
        meta = info.get("extmetadata", {})
        yield {
            "url": info.get("thumburl") or info.get("url"),
            "source": "wikimedia_commons",
            "page": info.get("descriptionurl", ""),
            "license": meta.get("LicenseShortName", {}).get("value", "unknown"),
            "author": meta.get("Artist", {}).get("value", "unknown"),
        }

def from_reddit(sub, limit=100):
    r = requests.get(f"https://www.reddit.com/r/{sub}/top.json", headers=HEADERS, timeout=30,
                     params={"t": "year", "limit": limit})
    if r.status_code != 200:
        return
    for post in r.json()["data"]["children"]:
        d = post["data"]
        if d.get("url", "").lower().endswith((".jpg", ".jpeg", ".png")):
            yield {"url": d["url"], "source": f"reddit/r/{sub}",
                   "page": "https://reddit.com" + d["permalink"],
                   "license": "unknown (check poster rights)", "author": d.get("author", "")}

# ---------- core ----------
def load_state():
    seen = set()
    if os.path.exists(META):
        with open(META, newline="", encoding="utf-8") as f:
            seen = {row["phash"] for row in csv.DictReader(f)}
    return seen

def collect(limit, use_filter):
    os.makedirs(IMG_DIR, exist_ok=True)
    seen = load_state()
    new_file = not os.path.exists(META)
    cat_filter = CatFilter() if use_filter else None
    saved = 0

    candidates = []
    for q in COMMONS_QUERIES:
        candidates.append(("commons", q))
    for s in SUBREDDITS:
        candidates.append(("reddit", s))

    with open(META, "a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["file", "phash", "source", "page", "license", "author", "url"])
        if new_file:
            w.writeheader()
        for kind, q in candidates:
            gen = from_commons(q) if kind == "commons" else from_reddit(q)
            try:
                for item in gen:
                    if saved >= limit:
                        return saved
                    try:
                        resp = requests.get(item["url"], headers=HEADERS, timeout=30)
                        img = Image.open(io.BytesIO(resp.content)).convert("RGB")
                    except Exception:
                        continue
                    if min(img.size) < 300:
                        continue
                    ph = str(imagehash.phash(img))
                    if ph in seen:
                        continue
                    if cat_filter and not cat_filter.accept(img):
                        continue
                    name = hashlib.sha1(item["url"].encode()).hexdigest()[:16] + ".jpg"
                    img.save(os.path.join(IMG_DIR, name), quality=90)
                    seen.add(ph)
                    w.writerow({"file": name, "phash": ph, **item})
                    f.flush()
                    saved += 1
                    print(f"[{saved}] {item['source']} -> {name}")
                    time.sleep(0.5)  # be polite
            except Exception as e:
                print(f"! {kind}:{q} failed: {e}")
    return saved

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=100, help="max new images per run")
    ap.add_argument("--no-filter", action="store_true", help="skip CLIP filtering (faster)")
    ap.add_argument("--loop", type=float, default=0, help="repeat every N hours (0 = run once)")
    a = ap.parse_args()
    while True:
        n = collect(a.limit, not a.no_filter)
        print(f"Done: {n} new images in {IMG_DIR}/")
        if not a.loop:
            break
        time.sleep(a.loop * 3600)