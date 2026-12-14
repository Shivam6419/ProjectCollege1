"""
Explainable AI Heart Disease Risk Prediction System
SHAP Explainability Engine
"""
import os
import sys
import json
from pathlib import Path
from typing import Dict, Any, List
import joblib
import numpy as np
import pandas as pd
import shap
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

# Ensure backend root is on Python path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))
from ml.preprocessing.preprocessor import (
    HeartDataPreprocessor,
    NUMERICAL_COLS,
    CATEGORICAL_COLS,
    PASSTHROUGH_COLS,
    FEATURE_SPECS
)

SAVED_MODELS_DIR = Path(__file__).resolve().parent.parent / "saved_models"
EXPLAINABILITY_DIR = Path(__file__).resolve().parent


# Map transformed columns to parent original features
def get_parent_feature(col_name: str) -> str:
    for cat in CATEGORICAL_COLS:
        if col_name.startswith(f"{cat}_"):
            return cat
    return col_name


class SHAPExplainerEngine:
    def __init__(self):
        self.model = None
        self.preprocessor = None
        self.explainer = None
        self.feature_names = []
        self.base_value = 0.5
        self.global_importance = []
        self.aggregated_global_importance = []
        self._load_artifacts()

    def _load_artifacts(self):
        model_path = SAVED_MODELS_DIR / "champion_model.joblib"
        prep_path = SAVED_MODELS_DIR / "preprocessor.joblib"
        data_path = SAVED_MODELS_DIR / "train_test_data.joblib"

        if not model_path.exists() or not prep_path.exists() or not data_path.exists():
            raise FileNotFoundError(
                f"Model artifacts not found in {SAVED_MODELS_DIR}. Run train.py first."
            )

        self.model = joblib.load(model_path)
        self.preprocessor = joblib.load(prep_path)
        split_data = joblib.load(data_path)

        self.feature_names = split_data["feature_names"]
        self.explainer = shap.TreeExplainer(self.model)

        # Set base value for positive class (HeartDisease = 1)
        ev = self.explainer.expected_value
        if isinstance(ev, (list, np.ndarray)):
            self.base_value = float(ev[1])
        else:
            self.base_value = float(ev)

        # Precompute or load global importance
        self._compute_global_importance(split_data["X_test_transformed"])

    def _compute_global_importance(self, X_test_transformed: pd.DataFrame):
        cache_path = EXPLAINABILITY_DIR / "global_importance.json"
        if cache_path.exists():
            try:
                with open(cache_path, "r") as f:
                    cached = json.load(f)
                    self.global_importance = cached.get("detailed", [])
                    self.aggregated_global_importance = cached.get("aggregated", [])
                    return
            except Exception:
                pass

        print("[*] Computing global SHAP feature importance across test cohort...")
        shap_vals = self.explainer.shap_values(X_test_transformed)
        if isinstance(shap_vals, np.ndarray) and shap_vals.ndim == 3:
            vals_class1 = shap_vals[:, :, 1]
        elif isinstance(shap_vals, list):
            vals_class1 = shap_vals[1]
        else:
            vals_class1 = shap_vals

        mean_abs = np.mean(np.abs(vals_class1), axis=0)
        detailed_list = []
        for name, val in zip(self.feature_names, mean_abs):
            detailed_list.append({
                "feature": name,
                "parent_feature": get_parent_feature(name),
                "mean_abs_shap": round(float(val), 4)
            })
        detailed_list.sort(key=lambda x: x["mean_abs_shap"], reverse=True)
        self.global_importance = detailed_list

        # Aggregate by parent feature
        agg_map = {}
        for item in detailed_list:
            parent = item["parent_feature"]
            agg_map[parent] = agg_map.get(parent, 0.0) + item["mean_abs_shap"]

        agg_list = [
            {"feature": k, "mean_abs_shap": round(v, 4)}
            for k, v in agg_map.items()
        ]
        agg_list.sort(key=lambda x: x["mean_abs_shap"], reverse=True)
        self.aggregated_global_importance = agg_list

        # Cache to disk
        with open(cache_path, "w") as f:
            json.dump({
                "detailed": self.global_importance,
                "aggregated": self.aggregated_global_importance,
                "base_value": round(self.base_value, 4)
            }, f, indent=2)

        # Generate static plot image for reports / research dashboard
        self._generate_static_plots(X_test_transformed, vals_class1)

    def _generate_static_plots(self, X_test_transformed, vals_class1):
        try:
            plt.figure(figsize=(10, 6))
            top_10 = self.aggregated_global_importance[:10]
            names = [x["feature"] for x in reversed(top_10)]
            vals = [x["mean_abs_shap"] for x in reversed(top_10)]

            plt.barh(names, vals, color="#0284c7")
            plt.xlabel("Mean |SHAP Value| (Impact on Model Risk Prediction)", fontsize=11)
            plt.title("Global Feature Importance (SHAP) - Heart Disease Risk", fontsize=13, fontweight="bold")
            plt.tight_layout()
            plot_path = EXPLAINABILITY_DIR / "global_shap_bar.png"
            plt.savefig(plot_path, dpi=200)
            plt.close()
            print(f"[+] Static global SHAP plot saved to: {plot_path}")
        except Exception as e:
            print(f"Warning: Could not save static plot: {e}")

    def explain_instance(self, input_features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Explain a single patient prediction using TreeExplainer.
        Returns:
            - predicted_class (0 or 1)
            - model_probability (0.0 to 1.0)
            - risk_category ('Low Risk', 'Moderate Risk', 'High Risk')
            - base_value
            - feature_contributions (sorted by impact)
            - top_risk_factors
            - top_protective_factors
            - natural_language_explanation
        """
        input_df = pd.DataFrame([input_features])
        transformed_df = self.preprocessor.transform(input_df)

        prob = float(self.model.predict_proba(transformed_df)[0, 1])
        predicted_class = int(prob >= 0.5)

        # Clinically calibrated risk categories
        if prob < 0.35:
            risk_category = "Low Risk"
        elif prob < 0.65:
            risk_category = "Moderate Risk"
        else:
            risk_category = "High Risk"

        # Compute SHAP values
        shap_vals = self.explainer.shap_values(transformed_df)
        if isinstance(shap_vals, np.ndarray) and shap_vals.ndim == 3:
            vals = shap_vals[0, :, 1]
        elif isinstance(shap_vals, list):
            vals = shap_vals[1][0]
        else:
            vals = shap_vals[0]

        feature_contributions = []
        parent_aggregates = {}

        for feat_name, shap_val, feat_val in zip(self.feature_names, vals, transformed_df.iloc[0]):
            parent = get_parent_feature(feat_name)
            raw_val = input_features.get(parent, feat_val)

            contrib_dict = {
                "feature": feat_name,
                "parent_feature": parent,
                "input_value": raw_val,
                "transformed_value": round(float(feat_val), 4),
                "shap_value": round(float(shap_val), 4),
                "impact": "increases_risk" if shap_val > 0 else "decreases_risk",
                "abs_impact": abs(float(shap_val))
            }
            feature_contributions.append(contrib_dict)

            # Aggregate to original 11 features
            if parent not in parent_aggregates:
                parent_aggregates[parent] = {
                    "feature": parent,
                    "input_value": raw_val,
                    "shap_value": 0.0
                }
            parent_aggregates[parent]["shap_value"] += float(shap_val)

        # Sort detailed and aggregated contributions
        feature_contributions.sort(key=lambda x: x["abs_impact"], reverse=True)

        agg_contributions = []
        for k, v in parent_aggregates.items():
            s_val = v["shap_value"]
            agg_contributions.append({
                "feature": k,
                "input_value": v["input_value"],
                "shap_value": round(s_val, 4),
                "impact": "increases_risk" if s_val > 0 else "decreases_risk",
                "abs_impact": abs(s_val)
            })
        agg_contributions.sort(key=lambda x: x["abs_impact"], reverse=True)

        risk_factors = [x for x in agg_contributions if x["shap_value"] > 0][:4]
        protective_factors = [x for x in agg_contributions if x["shap_value"] < 0][:4]

        # Natural language synthesis
        nl_summary = self._generate_nl_summary(
            prob=prob,
            risk_category=risk_category,
            base_value=self.base_value,
            risk_factors=risk_factors,
            protective_factors=protective_factors,
            input_features=input_features
        )

        return {
            "predicted_class": predicted_class,
            "model_probability": round(prob, 4),
            "risk_category": risk_category,
            "base_value": round(self.base_value, 4),
            "feature_contributions": feature_contributions,
            "aggregated_contributions": agg_contributions,
            "top_risk_factors": risk_factors,
            "top_protective_factors": protective_factors,
            "natural_language_explanation": nl_summary,
            "disclaimer": (
                "Educational research prototype: SHAP values quantify statistical attributions "
                "within the trained model and do not indicate direct medical causality or diagnosis."
            )
        }

    def _generate_nl_summary(
        self,
        prob: float,
        risk_category: str,
        base_value: float,
        risk_factors: List[Dict],
        protective_factors: List[Dict],
        input_features: Dict
    ) -> str:
        pct = round(prob * 100, 1)
        base_pct = round(base_value * 100, 1)

        summary_parts = [
            f"The AI model estimated a {pct}% probability of heart disease presence, placing this case in the {risk_category} bracket "
            f"(cohort baseline average: {base_pct}%)."
        ]

        if risk_factors:
            rf_descriptions = []
            for rf in risk_factors:
                f_name = rf["feature"]
                val = rf["input_value"]
                if f_name == "ST_Slope":
                    rf_descriptions.append(f"the peak exercise ST slope being '{val}' (+{rf['shap_value']:.2f})")
                elif f_name == "ChestPainType":
                    cpt_map = {"ASY": "asymptomatic", "TA": "typical angina", "ATA": "atypical angina", "NAP": "non-anginal pain"}
                    rf_descriptions.append(f"the chest pain type being {cpt_map.get(val, val)} (+{rf['shap_value']:.2f})")
                elif f_name == "ExerciseAngina":
                    ang = "present" if val == "Y" else "absent"
                    rf_descriptions.append(f"exercise-induced angina being {ang} (+{rf['shap_value']:.2f})")
                elif f_name == "Oldpeak":
                    rf_descriptions.append(f"an ST depression of {val} mm (+{rf['shap_value']:.2f})")
                elif f_name == "Age":
                    rf_descriptions.append(f"patient age of {val} years (+{rf['shap_value']:.2f})")
                elif f_name == "MaxHR":
                    rf_descriptions.append(f"a maximum heart rate of {val} bpm (+{rf['shap_value']:.2f})")
                else:
                    rf_descriptions.append(f"{f_name} ({val}, +{rf['shap_value']:.2f})")

            summary_parts.append(
                f"Key factors pushing the model's risk score higher were " + ", ".join(rf_descriptions) + "."
            )

        if protective_factors:
            pf_descriptions = []
            for pf in protective_factors:
                f_name = pf["feature"]
                val = pf["input_value"]
                if f_name == "ST_Slope" and val == "Up":
                    pf_descriptions.append(f"an upsloping ST segment ({pf['shap_value']:.2f})")
                elif f_name == "ChestPainType" and val in ["ATA", "NAP"]:
                    pf_descriptions.append(f"an atypical or non-anginal pain pattern ({pf['shap_value']:.2f})")
                elif f_name == "ExerciseAngina" and val == "N":
                    pf_descriptions.append(f"absence of exercise angina ({pf['shap_value']:.2f})")
                elif f_name == "MaxHR":
                    pf_descriptions.append(f"higher maximum heart rate of {val} bpm ({pf['shap_value']:.2f})")
                else:
                    pf_descriptions.append(f"{f_name} of {val} ({pf['shap_value']:.2f})")

            summary_parts.append(
                f"Conversely, factors reducing the estimated risk included " + ", ".join(pf_descriptions) + "."
            )

        summary_parts.append(
            "Note: These SHAP attributions reflect mathematical feature weights in the trained ensemble, not medical causality."
        )

        return " ".join(summary_parts)


# Singleton instance for efficient inference caching
_engine_instance = None

def get_shap_engine() -> SHAPExplainerEngine:
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = SHAPExplainerEngine()
    return _engine_instance


if __name__ == "__main__":
    engine = get_shap_engine()
    test_case = {
        "Age": 54,
        "Sex": "M",
        "ChestPainType": "ASY",
        "RestingBP": 140,
        "Cholesterol": 289,
        "FastingBS": 0,
        "RestingECG": "Normal",
        "MaxHR": 122,
        "ExerciseAngina": "N",
        "Oldpeak": 1.5,
        "ST_Slope": "Flat"
    }
    explanation = engine.explain_instance(test_case)
    print("\n--- Test Instance Explanation ---")
    print(f"Predicted Class: {explanation['predicted_class']}")
    print(f"Model Probability: {explanation['model_probability']}")
    print(f"Risk Category: {explanation['risk_category']}")
    print(f"Base Value: {explanation['base_value']}")
    print("\nTop Risk Factors (Pushing Risk Higher):")
    for f in explanation['top_risk_factors']:
        print(f"  + {f['feature']}: {f['shap_value']} (Input: {f['input_value']})")
    print("\nTop Protective Factors (Lowering Risk):")
    for f in explanation['top_protective_factors']:
        print(f"  - {f['feature']}: {f['shap_value']} (Input: {f['input_value']})")
    print(f"\nNatural Language Summary:\n{explanation['natural_language_explanation']}")
