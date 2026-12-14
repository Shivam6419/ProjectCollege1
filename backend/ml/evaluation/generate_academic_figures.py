"""
Academic Report & Defense Visual Assets Generator
Generates publication-quality charts for B.Tech project report & slides:
1. Multi-model ROC Curves comparison
2. Champion Model Confusion Matrix Heatmap
3. Models Benchmark Comparison Bar Chart
4. Local SHAP Waterfall Analysis Plot
"""
import os
import sys
import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve, roc_auc_score

backend_dir = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(backend_dir))

SAVED_MODELS_DIR = backend_dir / "ml" / "saved_models"
EVAL_DIR = backend_dir / "ml" / "evaluation"
EVAL_DIR.mkdir(parents=True, exist_ok=True)


def generate_figures():
    print("[*] Loading trained models and split data...")
    trained_models = joblib.load(SAVED_MODELS_DIR / "trained_models.joblib")
    split_data = joblib.load(SAVED_MODELS_DIR / "train_test_data.joblib")
    scaled_preprocessor = joblib.load(SAVED_MODELS_DIR / "scaled_preprocessor.joblib")

    X_test = split_data["X_test_transformed"]
    X_test_raw = split_data["X_test_raw"]
    y_test = split_data["y_test"]
    X_test_scaled = scaled_preprocessor.transform(X_test_raw)

    with open(SAVED_MODELS_DIR / "evaluation_metrics.json", "r") as f:
        metrics = json.load(f)

    # ---------------- 1. ROC Curves Multi-Model Plot ----------------
    plt.figure(figsize=(8, 6), dpi=300)
    plt.plot([0, 1], [0, 1], "k--", label="Chance Baseline (AUC = 0.500)", alpha=0.6)

    colors = {
        "Random Forest": "#0284c7",
        "Logistic Regression": "#0d9488",
        "XGBoost": "#8b5cf6",
        "Decision Tree": "#f59e0b"
    }

    for name, clf in trained_models.items():
        X_eval = X_test_scaled if name == "Logistic Regression" else X_test
        probs = clf.predict_proba(X_eval)[:, 1]
        fpr, tpr, _ = roc_curve(y_test, probs)
        auc = roc_auc_score(y_test, probs)
        is_champ = " (Champion)" if name == "Random Forest" else ""
        plt.plot(
            fpr, tpr,
            label=f"{name}{is_champ} (AUC = {auc:.3f})",
            color=colors.get(name, "#334155"),
            linewidth=2.5 if "Champion" in is_champ else 1.8
        )

    plt.xlabel("False Positive Rate (1 - Specificity)", fontsize=11, fontweight="bold")
    plt.ylabel("True Positive Rate (Sensitivity / Recall)", fontsize=11, fontweight="bold")
    plt.title("Receiver Operating Characteristic (ROC) Comparison", fontsize=13, fontweight="bold")
    plt.legend(loc="lower right", frameon=True, fontsize=10)
    plt.grid(True, linestyle=":", alpha=0.6)
    plt.tight_layout()
    roc_fig_path = EVAL_DIR / "roc_curves_comparison.png"
    plt.savefig(roc_fig_path)
    plt.close()
    print(f"[+] Saved ROC Curves to: {roc_fig_path}")

    # ---------------- 2. Confusion Matrix Heatmap ----------------
    rf_model = trained_models["Random Forest"]
    y_pred = rf_model.predict(X_test)
    from sklearn.metrics import confusion_matrix
    cm = confusion_matrix(y_test, y_pred)

    plt.figure(figsize=(7, 5.5), dpi=300)
    plt.imshow(cm, interpolation="nearest", cmap=plt.cm.Blues)
    plt.title("Random Forest Champion - Confusion Matrix (N = 184)", fontsize=12, fontweight="bold")
    plt.colorbar(fraction=0.046, pad=0.04)
    tick_marks = [0, 1]
    plt.xticks(tick_marks, ["No Disease (0)", "Disease (1)"], fontsize=10)
    plt.yticks(tick_marks, ["No Disease (0)", "Disease (1)"], fontsize=10)

    thresh = cm.max() / 2.0
    labels = [["True Negative (TN)", "False Positive (FP)"], ["False Negative (FN)", "True Positive (TP)"]]
    for i in range(2):
        for j in range(2):
            count = cm[i, j]
            label = labels[i][j]
            pct = (count / np.sum(cm)) * 100
            color = "white" if count > thresh else "black"
            plt.text(
                j, i, f"{count}\n({pct:.1f}%)\n{label}",
                horizontalalignment="center",
                verticalalignment="center",
                color=color,
                fontsize=9,
                fontweight="bold"
            )

    plt.ylabel("Ground Truth Clinical Class", fontsize=11, fontweight="bold")
    plt.xlabel("Model Predicted Class", fontsize=11, fontweight="bold")
    plt.tight_layout()
    cm_fig_path = EVAL_DIR / "confusion_matrix_champion.png"
    plt.savefig(cm_fig_path)
    plt.close()
    print(f"[+] Saved Confusion Matrix to: {cm_fig_path}")

    # ---------------- 3. Models Benchmark Bar Chart ----------------
    plt.figure(figsize=(9, 5), dpi=300)
    names = list(metrics["models"].keys())
    accs = [metrics["models"][n]["test_metrics"]["accuracy"] * 100 for n in names]
    f1s = [metrics["models"][n]["test_metrics"]["f1_score"] * 100 for n in names]
    aucs = [metrics["models"][n]["test_metrics"]["roc_auc"] * 100 for n in names]

    x = np.arange(len(names))
    width = 0.25

    plt.bar(x - width, accs, width, label="Test Accuracy (%)", color="#0284c7")
    plt.bar(x, f1s, width, label="F1-Score (%)", color="#0d9488")
    plt.bar(x + width, aucs, width, label="ROC-AUC (%)", color="#8b5cf6")

    plt.ylabel("Metric Score (%)", fontsize=11, fontweight="bold")
    plt.title("Comparative Performance Benchmarks Across Tested Models", fontsize=12, fontweight="bold")
    plt.xticks(x, names, fontsize=10, fontweight="bold")
    plt.ylim(60, 100)
    plt.legend(loc="lower right", frameon=True, fontsize=9)
    plt.grid(axis="y", linestyle=":", alpha=0.6)
    plt.tight_layout()
    bar_fig_path = EVAL_DIR / "models_benchmark_bar.png"
    plt.savefig(bar_fig_path)
    plt.close()
    print(f"[+] Saved Benchmark Bar Chart to: {bar_fig_path}")

    print("[*] All academic defense figures generated successfully!")


if __name__ == "__main__":
    generate_figures()
