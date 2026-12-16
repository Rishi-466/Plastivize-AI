"""Prepare the photo set: verify checksums, find near-duplicates, make train/val/test splits and resized copies.

Input:  ml/data/raw/plasticwaste-db/<CLASS>/images/*  (ml/download.py), checked against ml/data_manifest.json
Labels: the folder = resin class (PET, HDPE, PVC, LDPE, PP, PS).
Groups: photos whose 64-bit difference hash (dHash, 9x8 grey) differs in at most 6 bits are joined into one group
        (union-find), so near-copies (same item, burst shots, re-saves) never sit on both sides of a split.
Splits: StratifiedGroupKFold(n_splits=20, seed 42) on the groups -> folds 0-2 test (15%), 3-5 val (15%), rest train.
Output: ml/data/images/<CLASS>/<file>.jpg (shortest side 256 px, EXIF rotation applied), ml/data/labels.csv,
        ml/reports/data.json (counts, duplicates found).
Usage: ml/.venv/bin/python ml/prepare.py
"""
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from sklearn.model_selection import StratifiedGroupKFold

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "ml" / "data" / "raw" / "plasticwaste-db"
OUT = ROOT / "ml" / "data" / "images"
CLASSES = ["PET", "HDPE", "PVC", "LDPE", "PP", "PS"]
HAMMING = 6


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def dhash(im: Image.Image) -> int:
    g = np.asarray(im.convert("L").resize((9, 8), Image.Resampling.LANCZOS), dtype=np.int16)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    return int("".join("1" if b else "0" for b in bits), 2)


def main():
    manifest = json.loads((ROOT / "ml" / "data_manifest.json").read_text())["plasticwaste_db"]["sha256"]
    rows, bad = [], []
    for cls in CLASSES:
        for f in sorted((RAW / cls / "images").iterdir()):
            rel = f"{cls}/images/{f.name}"
            if rel not in manifest or sha256(f) != manifest[rel]:
                bad.append(rel)
                continue
            try:
                im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
                k = 256 / min(im.size)
                if k < 1:  # keep only the small copy in memory
                    im = im.resize((round(im.width * k), round(im.height * k)), Image.Resampling.LANCZOS)
            except Exception:
                bad.append(rel)
                continue
            rows.append({"label": cls, "raw": f, "im": im, "hash": dhash(im)})
    if bad:
        raise SystemExit(f"{len(bad)} files missing from or not matching ml/data_manifest.json, e.g. {bad[:3]}")

    # union-find over near-duplicate pairs
    parent = list(range(len(rows)))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    hashes = [r["hash"] for r in rows]
    pairs, cross = 0, []
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            if bin(hashes[i] ^ hashes[j]).count("1") <= HAMMING:
                pairs += 1
                if rows[i]["label"] != rows[j]["label"]:
                    cross.append([str(rows[i]["raw"].relative_to(RAW)), str(rows[j]["raw"].relative_to(RAW))])
                parent[find(i)] = find(j)
    groups = np.array([find(i) for i in range(len(rows))])
    y = np.array([r["label"] for r in rows])

    split = np.empty(len(rows), dtype=object)
    for fold, (_, idx) in enumerate(StratifiedGroupKFold(20, shuffle=True, random_state=42).split(np.zeros(len(rows)), y, groups)):
        split[idx] = "test" if fold < 3 else "val" if fold < 6 else "train"

    OUT.mkdir(parents=True, exist_ok=True)
    with open(ROOT / "ml" / "data" / "labels.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["label", "group", "split", "path"])
        for r, g, s in zip(rows, groups, split):
            dest = OUT / r["label"] / (r["raw"].stem + ".jpg")
            if not dest.exists():
                dest.parent.mkdir(parents=True, exist_ok=True)
                r["im"].save(dest, quality=92)
            w.writerow([r["label"], int(g), s, dest.relative_to(ROOT)])

    counts = {s: {c: int(((split == s) & (y == c)).sum()) for c in CLASSES} for s in ["train", "val", "test"]}
    report = {"photos": len(rows), "near_duplicate_pairs": pairs, "groups": int(len(set(groups))),
              "cross_class_near_duplicates": cross, "hamming_threshold": HAMMING, "counts": counts}
    (ROOT / "ml" / "reports").mkdir(parents=True, exist_ok=True)
    (ROOT / "ml" / "reports" / "data.json").write_text(json.dumps(report, indent=1) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k != "cross_class_near_duplicates"}, indent=1))
    print("cross-class near-duplicates:", len(cross))
    print(Counter(split))


if __name__ == "__main__":
    main()
