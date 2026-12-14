"""
Explainable AI Heart Disease Risk Prediction System
Model Training and Cross-Validation Pipeline
"""
import os
import sys
import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    roc_curve
)

# Ensure backend root is on Python path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from ml.preprocessing.preprocessor import HeartDataPreprocessor, TARGET_COL


DATASET_PATH = Path(__file__).resolve().parent.parent / "dataset" / "heart.csv"
SAVED_MODELS_DIR = Path(__file__).resolve().parent.parent / "saved_models"
RANDOM_STATE = 42


def train_and_evaluate():
    print(f"[*] Loading Heart Disease dataset from: {DATASET_PATH}")
    df = pd.read_csv(DATASET_PATH)
    print(f"[*] Total dataset shape: {df.shape}")

    X = df.drop(columns=[TARGET_COL])
    y = df[TARGET_COL]

    # Stratified 80/20 train-test split
    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=RANDOM_STATE, stratify=y
    )
    print(f"[*] Training samples: {len(X_train_raw)}, Testing samples: {len(X_test_raw)}")

    # Fit preprocessor strictly on training data
    preprocessor = HeartDataPreprocessor(scale_numerical=False)
    X_train = preprocessor.fit_transform(X_train_raw)
    X_test = preprocessor.transform(X_test_raw)

    print(f"[*] Transformed feature count: {X_train.shape[1]}")
    print(f"[*] Feature columns: {preprocessor.feature_names_out_}")

    # Standard scaled preprocessor specifically for Logistic Regression
    scaled_preprocessor = HeartDataPreprocessor(scale_numerical=True)
    X_train_scaled = scaled_preprocessor.fit_transform(X_train_raw)
    X_test_scaled = scaled_preprocessor.transform(X_test_raw)

    # Initialize candidate models
    models = {
        "Logistic Regression": {
            "model": LogisticRegression(max_iter=1000, random_state=RANDOM_STATE),
            "use_scaled": True
        },
        "Decision Tree": {
            "model": DecisionTreeClassifier(max_depth=5, min_samples_split=8, random_state=RANDOM_STATE),
            "use_scaled": False
        },
        "Random Forest": {
            "model": RandomForestClassifier(n_estimators=120, max_depth=6, min_samples_split=6, random_state=RANDOM_STATE),
            "use_scaled": False
        },
        "XGBoost": {
            "model": XGBClassifier(n_estimators=100, max_depth=4, learning_rate=0.08, eval_metric="logloss", random_state=RANDOM_STATE),
            "use_scaled": False
        }
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    model_results = {}
    best_model_name = None
    best_score = -1.0

    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    for name, config in models.items():
        clf = config["model"]
        is_scaled = config["use_scaled"]
        X_tr = X_train_scaled if is_scaled else X_train
        X_te = X_test_scaled if is_scaled else X_test

        # 5-fold Cross-Validation on Training set
        cv_scores = cross_validate(
            clf, X_tr, y_train, cv=cv,
            scoring=["accuracy", "precision", "recall", "f1", "roc_auc"]
        )

        # Fit model on entire train set
        clf.fit(X_tr, y_train)

        # Predict on held-out test set
        y_pred = clf.predict(X_te)
        y_prob = clf.predict_proba(X_te)[:, 1]

        # Calculate metrics
        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred))
        rec = float(recall_score(y_test, y_pred))
        f1 = float(f1_score(y_test, y_pred))
        auc = float(roc_auc_score(y_test, y_prob))

        # Confusion Matrix
        cm = confusion_matrix(y_test, y_pred).tolist()

        # ROC Curve (downsampled for clean JSON transfer)
        fpr, tpr, thresholds = roc_curve(y_test, y_prob)
        # Select 25 points evenly along the curve
        indices = np.linspace(0, len(fpr) - 1, 25, dtype=int)
        roc_points = [
            {"fpr": round(float(fpr[i]), 4), "tpr": round(float(tpr[i]), 4)}
            for i in indices
        ]

        model_results[name] = {
            "name": name,
            "test_metrics": {
                "accuracy": round(acc, 4),
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1_score": round(f1, 4),
                "roc_auc": round(auc, 4)
            },
            "cv_metrics": {
                "accuracy_mean": round(float(np.mean(cv_scores["test_accuracy"])), 4),
                "f1_mean": round(float(np.mean(cv_scores["test_f1"])), 4),
                "roc_auc_mean": round(float(np.mean(cv_scores["test_roc_auc"])), 4)
            },
            "confusion_matrix": cm,
            "roc_curve": roc_points,
            "sample_counts": {
                "train_samples": len(X_train),
                "test_samples": len(X_test),
                "true_negative": cm[0][0],
                "false_positive": cm[0][1],
                "false_negative": cm[1][0],
                "true_positive": cm[1][1]
            }
        }

        print(f"\n--- {name} ---")
        print(f"Accuracy:  {acc:.4f} (CV mean: {np.mean(cv_scores['test_accuracy']):.4f})")
        print(f"F1-Score:  {f1:.4f} (CV mean: {np.mean(cv_scores['test_f1']):.4f})")
        print(f"ROC-AUC:   {auc:.4f} (CV mean: {np.mean(cv_scores['test_roc_auc']):.4f})")
        print(f"Confusion Matrix: {cm}")

        # Champion selection criteria: Weighted combination of F1-score and ROC-AUC
        combined_score = 0.5 * f1 + 0.5 * auc
        if combined_score > best_score:
            best_score = combined_score
            best_model_name = name

    print(f"\n==========================================")
    print(f"[+] Champion Model Selected: {best_model_name} (Combined F1+AUC Score: {best_score:.4f})")
    print(f"==========================================")

    # Serialize preprocessor and all models
    joblib.dump(preprocessor, SAVED_MODELS_DIR / "preprocessor.joblib")
    joblib.dump(scaled_preprocessor, SAVED_MODELS_DIR / "scaled_preprocessor.joblib")

    trained_models_dict = {
        name: models[name]["model"] for name in models
    }
    joblib.dump(trained_models_dict, SAVED_MODELS_DIR / "trained_models.joblib")

    # Serialize champion model specifically
    champion_clf = models[best_model_name]["model"]
    joblib.dump(champion_clf, SAVED_MODELS_DIR / "champion_model.joblib")

    # Save train/test evaluation split data for reproducible SHAP background computation
    split_data = {
        "X_train_raw": X_train_raw,
        "X_test_raw": X_test_raw,
        "X_train_transformed": X_train,
        "X_test_transformed": X_test,
        "y_train": y_train,
        "y_test": y_test,
        "feature_names": preprocessor.feature_names_out_
    }
    joblib.dump(split_data, SAVED_MODELS_DIR / "train_test_data.joblib")

    # Save comprehensive metrics json for Research Dashboard
    metadata = {
        "champion_model_name": best_model_name,
        "best_score": round(best_score, 4),
        "dataset_name": "UCI Heart Disease Combined Federation",
        "total_records": len(df),
        "train_records": len(X_train),
        "test_records": len(X_test),
        "feature_names": preprocessor.feature_names_out_,
        "models": model_results
    }

    with open(SAVED_MODELS_DIR / "evaluation_metrics.json", "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"[+] Artifacts saved to: {SAVED_MODELS_DIR}")
    return metadata


if __name__ == "__main__":
    train_and_evaluate()
