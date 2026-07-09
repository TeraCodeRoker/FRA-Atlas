import sys
import csv
from pathlib import Path
from collections import Counter

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from croprec.engine import DistrictConditions
from croprec.recommend import recommend
from croprec.features import encode
import joblib

CSV_PATH  = "india_crop_dataset.csv"
MODEL_PATH = Path("models/model.joblib")
SPLIT_YEAR = 2022  # same as training

def load_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))

def to_cond(row):
    return DistrictConditions(
        district="row",
        rainfall_mm=float(row["rainfall_mm"]),
        groundwater=row["groundwater"],
        irrigation_pct=float(row["irrigation_pct"]),
        soil=row["soil"],
        season=row["season"],
        temperature_c=float(row["temperature_c"]),
    )

def evaluate():
    rows = load_csv(CSV_PATH)
    test_rows = [r for r in rows if int(r["year"]) >= SPLIT_YEAR]
    print(f"Test rows: {len(test_rows)} (year >= {SPLIT_YEAR})\n")

    model = joblib.load(MODEL_PATH)

    # Counters
    rule_top1 = rule_top3 = 0
    ml_top1   = ml_top3   = 0
    blend_top1 = blend_top3 = 0
    majority_hits = 0

    all_labels = [r["crop"] for r in rows if int(r["year"]) < SPLIT_YEAR]
    majority = Counter(all_labels).most_common(1)[0][0]

    for row in test_rows:
        truth = row["crop"]
        cond  = to_cond(row)

        # Blended result (what your API actually returns)
        result     = recommend(cond)
        blend_rank = [r.crop for r in result.recommendations]
        if truth == blend_rank[0]:       blend_top1 += 1
        if truth in blend_rank[:3]:      blend_top3 += 1

        # Rule only
        rule_result = recommend(cond, model=None, ml_scores=None,
                                model_path=Path("nonexistent/x.joblib"))
        rule_rank   = [r.crop for r in rule_result.recommendations]
        if truth == rule_rank[0]:        rule_top1 += 1
        if truth in rule_rank[:3]:       rule_top3 += 1

        # ML only (raw model)
        classes = list(model.classes_)
        proba   = model.predict_proba([encode(cond)])[0]
        ml_rank = [classes[i] for i in sorted(range(len(classes)), key=lambda i: -proba[i])]
        if truth == ml_rank[0]:          ml_top1 += 1
        if truth in ml_rank[:3]:         ml_top3 += 1

        # Majority baseline
        if truth == majority:            majority_hits += 1

    n = len(test_rows)
    print(f"{'Method':<30} {'Top-1':>8} {'Top-3':>8}")
    print("-" * 48)
    print(f"{'Majority baseline':<30} {majority_hits/n:>8.1%} {'N/A':>8}")
    print(f"{'Rule engine only':<30} {rule_top1/n:>8.1%} {rule_top3/n:>8.1%}")
    print(f"{'ML model only':<30} {ml_top1/n:>8.1%} {ml_top3/n:>8.1%}")
    print(f"{'Blended (your API)':<30} {blend_top1/n:>8.1%} {blend_top3/n:>8.1%}")
    print()
    print(f"Majority class in training: {majority}")

if __name__ == "__main__":
    evaluate()