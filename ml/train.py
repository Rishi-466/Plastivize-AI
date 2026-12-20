"""Train the resin head on DINOv2 features, choose settings on val, score the test split once.

Input:  ml/data/labels.csv (ml/prepare.py), ml/data/features.f32 + features.json (scripts/extract_features.ts)
Output: public/models/resin-head.json  (multinomial logistic regression, scaler folded into the weights,
                                        plus the "ask the person" confidence threshold)
        ml/reports/resin.json, ml/reports/resin.md
        ml/reports/metrics.json  (headline test numbers next to two baselines on the same split:
                                  always the most common class, and logistic regression on colour histograms)

Chosen on val only:
  C (L2 strength) and class_weight (None or "balanced"), by val macro-F1.
  The confidence threshold: the lowest top probability at which val answers above it are right at least
  TARGET_PRECISION of the time. Below it the app asks the person to pick the type.
Then the test split is scored once with those settings, and the exact head that was scored is deployed.

--feedback FILE adds exported in-app feedback (plastivize-scan-feedback.json) to the training split only,
so test numbers stay comparable between retrains. Feedback labelled "Other" is counted but not used (no class).
Usage: ml/.venv/bin/python ml/train.py [--feedback file.json]
"""
import argparse
import csv
import json
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_recall_fscore_support
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "ml" / "data"
CLASSES = ["PET", "HDPE", "PVC", "LDPE", "PP", "PS"]
GRID_C = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1.0]
GRID_WEIGHT = [None, "balanced"]
TARGET_PRECISION = 0.95  # was 0.90, which val met at 0.30: the app would then almost never ask


def load():
    rows = list(csv.DictReader(open(DATA / "labels.csv")))
    meta = json.loads((DATA / "features.json").read_text())
    X = np.fromfile(DATA / "features.f32", dtype=np.float32).reshape(meta["rows"], meta["dim"])
    assert len(rows) == len(X)
    return rows, X


def fit(X, y, C, weight):
    sc = StandardScaler().fit(X)
    clf = LogisticRegression(C=C, max_iter=5000, class_weight=weight).fit(sc.transform(X), y)
    W = clf.coef_ / sc.scale_
    b = clf.intercept_ - W @ sc.mean_
    return W, b


def proba(W, b, X):
    z = X @ W.T + b
    z -= z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)


def pick_threshold(p, y):
    """Lowest threshold whose accepted answers reach TARGET_PRECISION on val (grid of 0.01)."""
    top, pred = p.max(1), p.argmax(1)
    for t in np.arange(0.30, 1.0, 0.01):
        m = top >= t
        if m.sum() >= 10 and (pred[m] == y[m]).mean() >= TARGET_PRECISION:
            return round(float(t), 2)
    return 0.99


def scores(p, y, threshold):
    pred = p.argmax(1)
    top2 = np.argsort(-p, axis=1)[:, :2]
    sure = p.max(1) >= threshold
    prec, rec, f1, sup = precision_recall_fscore_support(y, pred, labels=range(len(CLASSES)), zero_division=0)
    return {
        "n": int(len(y)), "accuracy": round(accuracy_score(y, pred), 4), "macro_f1": round(f1_score(y, pred, average="macro"), 4),
        "top2_accuracy": round(float(np.mean([y[i] in top2[i] for i in range(len(y))])), 4),
        "sure_share": round(float(sure.mean()), 4), "accuracy_when_sure": round(float((pred[sure] == y[sure]).mean()), 4) if sure.any() else None,
        "accuracy_when_unsure": round(float((pred[~sure] == y[~sure]).mean()), 4) if (~sure).any() else None,
        "per_class": {c: {"precision": round(float(prec[i]), 3), "recall": round(float(rec[i]), 3), "f1": round(float(f1[i]), 3), "n": int(sup[i])} for i, c in enumerate(CLASSES)},
        "confusion": confusion_matrix(y, pred, labels=range(len(CLASSES))).tolist(),
    }


def colour_histograms(rows):
    """Baseline features without the pretrained encoder: a joint 8x8x8 RGB histogram of each 256 px photo (512 numbers)."""
    out = np.zeros((len(rows), 512), dtype=np.float32)
    for i, r in enumerate(rows):
        a = np.asarray(Image.open(ROOT / r["path"]).convert("RGB").resize((64, 64)), dtype=np.int32) // 32
        idx = (a[..., 0] * 64 + a[..., 1] * 8 + a[..., 2]).ravel()
        out[i] = np.bincount(idx, minlength=512) / idx.size
    return out


def baselines(rows, y, tr, va, te):
    """Two baselines scored on the same test split as the model."""
    majority = int(np.bincount(y[tr]).argmax())
    pred = np.full(te.sum(), majority)
    maj = {"what": f"always answer the most common training class ({CLASSES[majority]})",
           "accuracy": round(accuracy_score(y[te], pred), 4), "macro_f1": round(f1_score(y[te], pred, average="macro"), 4)}
    H = colour_histograms(rows)
    best = None
    for C in GRID_C:
        W, b = fit(H[tr], y[tr], C, "balanced")
        f1 = f1_score(y[va], proba(W, b, H[va]).argmax(1), average="macro")
        if best is None or f1 > best[0]:
            best = (f1, C, W, b)
    pred = proba(best[2], best[3], H[te]).argmax(1)
    hist = {"what": "logistic regression on 8x8x8 RGB colour histograms (no pretrained encoder), C chosen on val",
            "C": best[1], "accuracy": round(accuracy_score(y[te], pred), 4), "macro_f1": round(f1_score(y[te], pred, average="macro"), 4)}
    return {"majority_class": maj, "colour_histogram_logreg": hist}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--feedback")
    args = ap.parse_args()
    rows, X = load()
    y = np.array([CLASSES.index(r["label"]) for r in rows])
    split = np.array([r["split"] for r in rows])
    tr, va, te = split == "train", split == "val", split == "test"

    fb_X, fb_y, fb_other = np.zeros((0, X.shape[1]), dtype=np.float32), np.zeros(0, dtype=int), 0
    if args.feedback:
        fb = [f for f in json.loads(Path(args.feedback).read_text()) if len(f.get("features", [])) == X.shape[1]]
        fb_other = sum(f["label"] not in CLASSES for f in fb)
        fb = [f for f in fb if f["label"] in CLASSES]
        if fb:
            fb_X = np.array([f["features"] for f in fb], dtype=np.float32)
            fb_y = np.array([CLASSES.index(f["label"]) for f in fb])
        print(f"feedback: {len(fb)} rows added to train, {fb_other} labelled Other (not used)")

    Xtr, ytr = np.vstack([X[tr], fb_X]), np.concatenate([y[tr], fb_y])
    trials = []
    for weight in GRID_WEIGHT:
        for C in GRID_C:
            W, b = fit(Xtr, ytr, C, weight)
            f1 = f1_score(y[va], proba(W, b, X[va]).argmax(1), average="macro")
            trials.append({"C": C, "class_weight": weight, "val_macro_f1": round(float(f1), 4), "W": W, "b": b})
            print(f"C={C} weight={weight} val macro-F1={f1:.4f}")
    best = max(trials, key=lambda t: t["val_macro_f1"])
    p_val = proba(best["W"], best["b"], X[va])
    threshold = pick_threshold(p_val, y[va])
    print("chosen:", best["C"], best["class_weight"], "threshold", threshold)

    # The single test evaluation.
    p_test = proba(best["W"], best["b"], X[te])
    report = {
        "date": date.today().isoformat(), "features": "DINOv2-small int8 (onnx-community/dinov2-small), CLS + mean patch (768)",
        "data": "PlasticWaste-DB (Mendeley Data, DOI 10.17632/tvfx5dspf3.1, CC BY 4.0)", "classes": CLASSES,
        "counts": {s: {c: int(((split == s) & (y == i)).sum()) for i, c in enumerate(CLASSES)} for s in ["train", "val", "test"]},
        "feedback_rows": int(len(fb_y)), "grid": {"C": GRID_C, "class_weight": [str(w) for w in GRID_WEIGHT]},
        "val": [{k: t[k] for k in ("C", "class_weight", "val_macro_f1")} for t in trials],
        "chosen": {"C": best["C"], "class_weight": best["class_weight"], "val_macro_f1": best["val_macro_f1"], "threshold": threshold,
                   "target_precision_when_sure": TARGET_PRECISION, "val_at_threshold": scores(p_val, y[va], threshold)},
        "test": scores(p_test, y[te], threshold),
        "note": "The test split was first scored with the 0.90 target (threshold 0.30, accuracy 0.905). The target was then raised to "
                "0.95 from the val numbers alone; the weights, and so accuracy, F1 and the confusion table, are unchanged.",
    }
    (ROOT / "ml" / "reports").mkdir(parents=True, exist_ok=True)
    (ROOT / "ml" / "reports" / "resin.json").write_text(json.dumps(report, indent=1) + "\n")

    t = report["test"]
    metrics = {
        "date": report["date"], "task": "photo -> plastic resin type (6 classes)", "data": report["data"],
        "split": "ml/prepare.py: near-duplicate groups, StratifiedGroupKFold(20, shuffle=True, random_state=42); 15% test, 15% val",
        "n": {s: int((split == s).sum()) for s in ["train", "val", "test"]},
        "model": {"what": "logistic regression on frozen DINOv2-small features (int8 ONNX, run in the browser)",
                  "accuracy": t["accuracy"], "macro_f1": t["macro_f1"], "top2_accuracy": t["top2_accuracy"],
                  "threshold": threshold, "sure_share": t["sure_share"], "accuracy_when_sure": t["accuracy_when_sure"]},
        "baselines": baselines(rows, y, tr, va, te),
    }
    (ROOT / "ml" / "reports" / "metrics.json").write_text(json.dumps(metrics, indent=1) + "\n")

    t = report["test"]
    md = [f"# Resin classifier, test split ({report['date']})", "", report["note"], "",
          f"Chosen on val: C = {best['C']}, class_weight = {best['class_weight']}, threshold = {threshold}.", "",
          f"- accuracy {t['accuracy']:.3f}, macro-F1 {t['macro_f1']:.3f}, top-2 accuracy {t['top2_accuracy']:.3f} (n = {t['n']})",
          f"- sure on {t['sure_share']:.1%} of photos; accuracy when sure {t['accuracy_when_sure']}, when unsure {t['accuracy_when_unsure']}", "",
          "| class | precision | recall | F1 | n |", "|---|---|---|---|---|"]
    md += [f"| {c} | {v['precision']:.3f} | {v['recall']:.3f} | {v['f1']:.3f} | {v['n']} |" for c, v in t["per_class"].items()]
    md += ["", "Confusion (rows = true, columns = predicted, order " + ", ".join(CLASSES) + "):", ""]
    md += ["    " + " ".join(f"{v:4d}" for v in r) for r in t["confusion"]]
    (ROOT / "ml" / "reports" / "resin.md").write_text("\n".join(md) + "\n")

    head = {"dim": int(X.shape[1]), "labels": CLASSES, "W": [[round(float(v), 6) for v in w] for w in best["W"]],
            "b": [round(float(v), 6) for v in best["b"]], "threshold": threshold,
            "version": f"{report['date']} C={best['C']} w={best['class_weight']}{' +fb' + str(len(fb_y)) if len(fb_y) else ''}"}
    (ROOT / "public" / "models" / "resin-head.json").write_text(json.dumps(head) + "\n")
    print("\n".join(md))


if __name__ == "__main__":
    main()
