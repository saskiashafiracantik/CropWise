import json
import os
import time
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.tree import DecisionTreeClassifier

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "data", "Crop_recommendation.csv")
MODEL_PATH = os.path.join(ROOT, "models", "cropwise_models.joblib")
EXPORT_DIR = os.path.join(ROOT, "web", "src", "data")
EXPORT_MODEL_PATH = os.path.join(EXPORT_DIR, "cropwiseModel.json")
EXPORT_STATS_PATH = os.path.join(EXPORT_DIR, "cropwiseAnalytics.json")

FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET = "label"
RANDOM_STATE = 42


def serialize_tree(tree_estimator):
    """Serialize a sklearn DecisionTreeClassifier into a compact dict for exact browser inference."""
    t = tree_estimator.tree_
    # feature index (-2 means leaf)
    feat = [int(x) for x in t.feature]
    thresh = [round(float(x), 6) if x != -2.0 else 0 for x in t.threshold]
    left = [int(x) for x in t.children_left]
    right = [int(x) for x in t.children_right]
    # Store sparse probabilities for leaf nodes (and all nodes for DT path inspection if needed)
    leaves = {}
    for node_id in range(t.node_count):
        if left[node_id] == -1:  # leaf node
            counts = t.value[node_id][0]
            total = float(counts.sum())
            if total > 0:
                probs = counts / total
            else:
                probs = np.zeros_like(counts)
            # Only store non-zero class probabilities
            sparse = [
                [int(c), round(float(p), 6)]
                for c, p in enumerate(probs)
                if p > 1e-9
            ]
            leaves[str(node_id)] = sparse
    return {
        "f": feat,
        "t": thresh,
        "l": left,
        "r": right,
        "v": leaves,
    }


def predict_tree_py(tree_dict, row):
    node = 0
    f = tree_dict["f"]
    t = tree_dict["t"]
    l = tree_dict["l"]
    r = tree_dict["r"]
    while l[node] != -1:
        if row[f[node]] <= t[node]:
            node = l[node]
        else:
            node = r[node]
    return tree_dict["v"][str(node)]


def main():
    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    os.makedirs(EXPORT_DIR, exist_ok=True)

    df = pd.read_csv(DATA_PATH)
    df_clean = df.dropna(subset=FEATURES + [TARGET]).reset_index(drop=True)
    X = df_clean[FEATURES]
    y = df_clean[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, stratify=y, random_state=RANDOM_STATE
    )
    labels = sorted(y.unique().tolist())
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    # 1. Decision Tree GridSearchCV (exact match to notebook Cell 17)
    dt_param_grid = {
        "criterion": ["gini", "entropy"],
        "max_depth": [5, 10, 15, None],
        "min_samples_split": [2, 5, 10],
    }
    t0 = time.time()
    dt_search = GridSearchCV(
        DecisionTreeClassifier(random_state=RANDOM_STATE),
        dt_param_grid,
        cv=cv,
        scoring="f1_macro",
        n_jobs=-1,
        refit=True,
    )
    dt_search.fit(X_train, y_train)
    dt_model = dt_search.best_estimator_
    print(f"DT done in {time.time() - t0:.1f}s | best: {dt_search.best_params_} | cv: {dt_search.best_score_:.4f}")

    # 2. Random Forest GridSearchCV (exact match to notebook Cell 19)
    rf_param_grid = {
        "n_estimators": [100, 200],
        "max_depth": [10, 20, None],
        "min_samples_split": [2, 5],
    }
    t0 = time.time()
    rf_search = GridSearchCV(
        RandomForestClassifier(random_state=RANDOM_STATE, n_jobs=-1),
        rf_param_grid,
        cv=cv,
        scoring="f1_macro",
        n_jobs=-1,
        refit=True,
    )
    rf_search.fit(X_train, y_train)
    rf_model = rf_search.best_estimator_
    print(f"RF done in {time.time() - t0:.1f}s | best: {rf_search.best_params_} | cv: {rf_search.best_score_:.4f}")

    def metrik_dict(model):
        y_pred = model.predict(X_test)
        rep = classification_report(
            y_test, y_pred, labels=labels, zero_division=0, output_dict=True
        )
        return {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 6),
            "precision_macro": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "recall_macro": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "f1_macro": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)), 6),
            "report": {
                lbl: {
                    "precision": round(float(rep[lbl]["precision"]), 4),
                    "recall": round(float(rep[lbl]["recall"]), 4),
                    "f1": round(float(rep[lbl]["f1-score"]), 4),
                    "support": int(rep[lbl]["support"]),
                }
                for lbl in labels
            },
        }

    dt_metrics = metrik_dict(dt_model)
    rf_metrics = metrik_dict(rf_model)
    print(f"DT Test Accuracy: {dt_metrics['accuracy']:.4f}, F1: {dt_metrics['f1_macro']:.4f}")
    print(f"RF Test Accuracy: {rf_metrics['accuracy']:.4f}, F1: {rf_metrics['f1_macro']:.4f}")

    # Test notebook example (Cell 29)
    contoh = pd.DataFrame(
        [{"N": 79.9, "P": 47.6, "K": 39.9, "temperature": 23.7, "humidity": 82.3, "ph": 6.4, "rainfall": 236.2}],
        columns=FEATURES,
    )
    proba = rf_model.predict_proba(contoh)[0]
    top5 = sorted(zip(rf_model.classes_, proba), key=lambda x: x[1], reverse=True)[:5]
    print("Notebook contoh RF top 5:", [(c, f"{p*100:.2f}%") for c, p in top5])

    # Save joblib bundle matching notebook Cell 31
    bundle = {
        "features": FEATURES,
        "target": TARGET,
        "classes": labels,
        "default_model": "Random Forest",
        "models": {"Decision Tree": dt_model, "Random Forest": rf_model},
        "best_params": {
            "Decision Tree": dt_search.best_params_,
            "Random Forest": rf_search.best_params_,
        },
        "metrics": {"Decision Tree": dt_metrics, "Random Forest": rf_metrics},
        "confusion_matrix": {
            "Decision Tree": confusion_matrix(y_test, dt_model.predict(X_test), labels=labels),
            "Random Forest": confusion_matrix(y_test, rf_model.predict(X_test), labels=labels),
        },
        "feature_importance": {
            "Decision Tree": dict(zip(FEATURES, dt_model.feature_importances_.tolist())),
            "Random Forest": dict(zip(FEATURES, rf_model.feature_importances_.tolist())),
        },
    }
    joblib.dump(bundle, MODEL_PATH, compress=3)
    print("Saved joblib model:", MODEL_PATH)

    # Serialize trees for exact client-side inference
    dt_serialized = serialize_tree(dt_model)
    rf_serialized = [serialize_tree(est) for est in rf_model.estimators_]

    # Verify serialized RF matches sklearn RF on all test samples
    X_test_arr = X_test.to_numpy()
    rf_sklearn_proba = rf_model.predict_proba(X_test)
    max_diff = 0.0
    n_trees = len(rf_serialized)
    for i in range(len(X_test_arr)):
        probs = np.zeros(len(labels))
        row = X_test_arr[i]
        for tree in rf_serialized:
            for c_idx, p in predict_tree_py(tree, row):
                probs[c_idx] += p
        probs /= n_trees
        diff = np.max(np.abs(probs - rf_sklearn_proba[i]))
        if diff > max_diff:
            max_diff = diff
    print(f"Max serialization probability diff across 440 test rows: {max_diff:.8f}")

    # Export model JSON
    model_json = {
        "features": FEATURES,
        "classes": labels,
        "decisionTree": dt_serialized,
        "randomForest": rf_serialized,
    }
    with open(EXPORT_MODEL_PATH, "w") as f:
        json.dump(model_json, f, separators=(",", ":"))
    print(f"Exported {EXPORT_MODEL_PATH} ({os.path.getsize(EXPORT_MODEL_PATH) / 1024:.1f} KB)")

    # Build Analytics & Dataset JSON
    desc = df_clean[FEATURES].describe()
    feature_stats = {}
    histograms = {}
    for col in FEATURES:
        feature_stats[col] = {
            "count": int(desc.loc["count", col]),
            "mean": round(float(desc.loc["mean", col]), 2),
            "std": round(float(desc.loc["std", col]), 2),
            "min": round(float(desc.loc["min", col]), 2),
            "p25": round(float(desc.loc["25%", col]), 2),
            "p50": round(float(desc.loc["50%", col]), 2),
            "p75": round(float(desc.loc["75%", col]), 2),
            "max": round(float(desc.loc["max", col]), 2),
        }
        counts, edges = np.histogram(df_clean[col], bins=20)
        histograms[col] = [
            {
                "bin": f"{edges[i]:.1f}",
                "range": f"{edges[i]:.1f}–{edges[i+1]:.1f}",
                "count": int(counts[i]),
            }
            for i in range(len(counts))
        ]

    corr = df_clean[FEATURES].corr()
    corr_matrix = [
        [round(float(corr.iloc[i, j]), 2) for j in range(len(FEATURES))]
        for i in range(len(FEATURES))
    ]

    crop_profiles = {}
    for lbl in labels:
        sub = df_clean[df_clean[TARGET] == lbl]
        profile = {"count": int(len(sub))}
        for col in FEATURES:
            profile[col] = {
                "mean": round(float(sub[col].mean()), 2),
                "min": round(float(sub[col].min()), 2),
                "max": round(float(sub[col].max()), 2),
                "p25": round(float(sub[col].quantile(0.25)), 2),
                "p75": round(float(sub[col].quantile(0.75)), 2),
                "std": round(float(sub[col].std()), 2),
            }
        crop_profiles[lbl] = profile

    analytics_json = {
        "dataset": {
            "totalRows": int(len(df_clean)),
            "trainRows": int(len(X_train)),
            "testRows": int(len(X_test)),
            "numClasses": len(labels),
            "missingValues": int(df.isna().sum().sum()),
            "duplicates": int(df.duplicated().sum()),
            "features": FEATURES,
            "classes": labels,
            "featureStats": feature_stats,
            "histograms": histograms,
            "correlationMatrix": corr_matrix,
            "cropProfiles": crop_profiles,
        },
        "models": {
            "defaultModel": "Random Forest",
            "bestParams": {
                "Decision Tree": dt_search.best_params_,
                "Random Forest": rf_search.best_params_,
            },
            "cvScores": {
                "Decision Tree": round(float(dt_search.best_score_), 4),
                "Random Forest": round(float(rf_search.best_score_), 4),
            },
            "metrics": {
                "Decision Tree": dt_metrics,
                "Random Forest": rf_metrics,
            },
            "featureImportance": {
                "Decision Tree": {
                    k: round(float(v) * 100, 2)
                    for k, v in zip(FEATURES, dt_model.feature_importances_)
                },
                "Random Forest": {
                    k: round(float(v) * 100, 2)
                    for k, v in zip(FEATURES, rf_model.feature_importances_)
                },
            },
            "confusionMatrix": {
                "Decision Tree": confusion_matrix(
                    y_test, dt_model.predict(X_test), labels=labels
                ).tolist(),
                "Random Forest": confusion_matrix(
                    y_test, rf_model.predict(X_test), labels=labels
                ).tolist(),
            },
        },
    }
    with open(EXPORT_STATS_PATH, "w") as f:
        json.dump(analytics_json, f, indent=2)
    print(f"Exported {EXPORT_STATS_PATH} ({os.path.getsize(EXPORT_STATS_PATH) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
