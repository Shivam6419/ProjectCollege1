"""
Explainable AI Heart Disease Risk Prediction System
Data Preprocessing Pipeline
"""
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer


NUMERICAL_COLS = ["Age", "RestingBP", "Cholesterol", "MaxHR", "Oldpeak"]
ZERO_IMPUTE_COLS = ["RestingBP", "Cholesterol"]
CATEGORICAL_COLS = ["Sex", "ChestPainType", "RestingECG", "ExerciseAngina", "ST_Slope"]
PASSTHROUGH_COLS = ["FastingBS"]
TARGET_COL = "HeartDisease"

# Valid allowable clinical values for validation
FEATURE_SPECS = {
    "Age": {"type": int, "min": 25, "max": 90, "unit": "years"},
    "Sex": {"type": str, "values": ["M", "F"]},
    "ChestPainType": {"type": str, "values": ["TA", "ATA", "NAP", "ASY"]},
    "RestingBP": {"type": int, "min": 70, "max": 240, "unit": "mm Hg"},
    "Cholesterol": {"type": int, "min": 80, "max": 650, "unit": "mg/dL"},
    "FastingBS": {"type": int, "values": [0, 1]},
    "RestingECG": {"type": str, "values": ["Normal", "ST", "LVH"]},
    "MaxHR": {"type": int, "min": 60, "max": 220, "unit": "bpm"},
    "ExerciseAngina": {"type": str, "values": ["Y", "N"]},
    "Oldpeak": {"type": float, "min": -3.0, "max": 7.0, "unit": "mm"},
    "ST_Slope": {"type": str, "values": ["Up", "Flat", "Down"]}
}


class ClinicalImputer(BaseEstimator, TransformerMixin):
    """
    Imputes biologically invalid zeros in RestingBP and Cholesterol
    using the training set medians (strictly preventing data leakage).
    """
    def __init__(self):
        self.medians_ = {}

    def fit(self, X, y=None):
        X_df = pd.DataFrame(X).copy()
        for col in ZERO_IMPUTE_COLS:
            if col in X_df.columns:
                positive_vals = X_df[col][X_df[col] > 0]
                self.medians_[col] = float(positive_vals.median() if len(positive_vals) > 0 else 120.0)
        return self

    def transform(self, X):
        X_df = pd.DataFrame(X).copy()
        for col, med in self.medians_.items():
            if col in X_df.columns:
                X_df[col] = X_df[col].replace(0, med)
                # Handle possible NaNs as well
                X_df[col] = X_df[col].fillna(med)
        return X_df


class HeartDataPreprocessor:
    """
    Complete Preprocessing Pipeline combining clinical imputation,
    categorical encoding (OneHotEncoder), and numerical standardization.
    """
    def __init__(self, scale_numerical: bool = False):
        self.scale_numerical = scale_numerical
        self.imputer = ClinicalImputer()
        self.transformer = None
        self.feature_names_out_ = []
        self.categorical_mapping_ = {}

    def fit(self, X: pd.DataFrame, y=None):
        X_imputed = self.imputer.fit_transform(X)

        transformers = [
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_COLS),
            ("pass", "passthrough", PASSTHROUGH_COLS)
        ]

        if self.scale_numerical:
            transformers.append(("num", StandardScaler(), NUMERICAL_COLS))
        else:
            transformers.append(("num", "passthrough", NUMERICAL_COLS))

        self.transformer = ColumnTransformer(transformers=transformers, remainder="drop")
        self.transformer.fit(X_imputed)

        # Build feature names
        cat_encoder = self.transformer.named_transformers_["cat"]
        cat_feature_names = cat_encoder.get_feature_names_out(CATEGORICAL_COLS).tolist()
        self.feature_names_out_ = cat_feature_names + PASSTHROUGH_COLS + NUMERICAL_COLS
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        X_imputed = self.imputer.transform(X)
        arr = self.transformer.transform(X_imputed)
        return pd.DataFrame(arr, columns=self.feature_names_out_, index=X.index)

    def fit_transform(self, X: pd.DataFrame, y=None) -> pd.DataFrame:
        return self.fit(X, y).transform(X)
