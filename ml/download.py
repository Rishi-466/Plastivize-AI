"""Download everything the ML pipeline needs and check SHA-256 checksums.

  Dataset -> ml/data/raw/plasticwaste-db/<class>/<images|labels>/   (git-ignored)
    PlasticWaste-DB, Mendeley Data, DOI 10.17632/tvfx5dspf3.1, CC BY 4.0
    (Suprove Chandra Sarkar, Jannatul Jeor Bushra, MD Siyam Hossain; Daffodil International University).
    2,229 photos of plastic waste in six resin classes (PET, HDPE, PVC, LDPE, PP, PS), with YOLO boxes
    around each whole object.
  Models -> public/models/   (committed; this just re-creates them)
    dinov2-small/  onnx-community/dinov2-small (facebook/dinov2-small, Apache-2.0), int8 ONNX
    minilm/        Xenova/all-MiniLM-L6-v2 (sentence-transformers, Apache-2.0), int8 ONNX
    whisper-tiny/  onnx-community/whisper-tiny (openai/whisper-tiny, Apache-2.0), int8 ONNX, voice input

Every dataset file is checked against the SHA-256 that Mendeley publishes for it, and the list of files with
their checksums is written to ml/data_manifest.json. Later runs fail if a file's checksum differs from the
manifest, so the training data cannot drift unnoticed.
Resumable: files that already exist with the right size are skipped.
Usage (from the repo root): ml/.venv/bin/python ml/download.py
"""
import hashlib
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "ml" / "data" / "raw" / "plasticwaste-db"
MODELS = ROOT / "public" / "models"
MANIFEST = ROOT / "ml" / "data_manifest.json"
UA = {"User-Agent": "plastivize-ml/1.0"}

DATASET_ID, VERSION = "tvfx5dspf3", 1
MODEL_FILES = {
    "dinov2-small": ("onnx-community/dinov2-small", "8b1f705a3a7f6f062f6bdd21986c1583d3ef105d",
                     ["config.json", "preprocessor_config.json", "onnx/model_quantized.onnx"]),
    "minilm": ("Xenova/all-MiniLM-L6-v2", "751bff37182d3f1213fa05d7196b954e230abad9",
               ["config.json", "tokenizer.json", "tokenizer_config.json", "special_tokens_map.json", "onnx/model_quantized.onnx"]),
    "whisper-tiny": ("onnx-community/whisper-tiny", "ff4177021cc41f7db950912b73ea4fdf7d01d8e7",
                     ["config.json", "generation_config.json", "preprocessor_config.json", "tokenizer.json", "tokenizer_config.json",
                      "special_tokens_map.json", "added_tokens.json", "normalizer.json",
                      "onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx"]),
}


def get_json(url: str):
    for attempt in range(6):  # the Mendeley API sometimes answers 502 for a moment
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except OSError:
            if attempt == 5:
                raise
            time.sleep(5 * (attempt + 1))


def fetch(url: str, dest: Path, size: int | None = None):
    if dest.exists() and (size is None or dest.stat().st_size == size):
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    # Mendeley sometimes answers a busy moment with a short error body instead of the file: check the size, retry.
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r, open(tmp, "wb") as f:
                while chunk := r.read(1 << 20):
                    f.write(chunk)
        except OSError:  # timeouts and dropped connections: try again
            time.sleep(2 * (attempt + 1))
            continue
        if size is None or tmp.stat().st_size == size:
            tmp.rename(dest)
            return
        time.sleep(2 * (attempt + 1))
    raise SystemExit(f"could not download {dest.relative_to(ROOT)} (size never matched)")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(1 << 20):
            h.update(chunk)
    return h.hexdigest()


def main():
    meta = get_json(f"https://data.mendeley.com/public-api/datasets/{DATASET_ID}?version={VERSION}")
    if meta["data_licence"]["short_name"] != "CC BY 4.0":
        raise SystemExit(f"unexpected licence: {meta['data_licence']['short_name']}")
    folders = {f["id"]: f for f in get_json(f"https://data.mendeley.com/public-api/datasets/{DATASET_ID}/folders/{VERSION}")}

    # The class folder is the parent of each images/ or labels/ folder ("PET", "HDPE", ...).
    leaf = {fid: f"{folders[f['parent_id']]['name']}/{f['name']}" for fid, f in folders.items()
            if f["name"] in ("images", "labels") and f.get("parent_id") in folders}
    files = [f for fid in leaf for f in get_json(
        f"https://data.mendeley.com/public-api/datasets/{DATASET_ID}/files?folder_id={fid}&version={VERSION}")]
    old = json.loads(MANIFEST.read_text()).get("plasticwaste_db", {}).get("sha256", {}) if MANIFEST.exists() else {}

    def one(f):
        rel = f"{leaf[f['folder_id']]}/{f['filename']}"
        dest = RAW / rel
        fetch(f["content_details"]["download_url"], dest, f["size"])
        digest = sha256(dest)
        if digest != f["content_details"]["sha256_hash"]:
            raise SystemExit(f"checksum mismatch against Mendeley: {rel}")
        if rel in old and old[rel] != digest:
            raise SystemExit(f"checksum differs from ml/data_manifest.json: {rel}")
        return rel, digest

    with ThreadPoolExecutor(4) as pool:
        data = dict(sorted(pool.map(one, files)))
    manifest = {
        "plasticwaste_db": {"doi": meta["doi"]["id"], "version": VERSION, "licence": "CC BY 4.0",
                            "authors": "Suprove Chandra Sarkar, Jannatul Jeor Bushra, MD Siyam Hossain",
                            "files": len(data), "bytes": sum(f["size"] for f in files), "sha256": data},
        "models": {},
    }
    for name, (repo, rev, paths) in MODEL_FILES.items():
        for p in paths:
            dest = MODELS / name / p
            fetch(f"https://huggingface.co/{repo}/resolve/{rev}/{p}", dest)
            manifest["models"][f"{name}/{p}"] = {"repo": repo, "revision": rev, "sha256": sha256(dest)}
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n")
    print(f"wrote ml/data_manifest.json ({len(data)} dataset files)")


if __name__ == "__main__":
    main()
