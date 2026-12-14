"""
Prediction Input and Response Pydantic Schemas
"""
from typing import Dict, Any, List, Optional, Literal
from pydantic import BaseModel, Field


class HeartPredictionInput(BaseModel):
    Age: int = Field(..., ge=20, le=100, description="Age in years (20-100)", examples=[54])
    Sex: Literal["M", "F"] = Field(..., description="Biological sex: M = Male, F = Female", examples=["M"])
    ChestPainType: Literal["TA", "ATA", "NAP", "ASY"] = Field(
        ...,
        description="TA: Typical Angina, ATA: Atypical Angina, NAP: Non-Anginal Pain, ASY: Asymptomatic",
        examples=["ASY"]
    )
    RestingBP: int = Field(..., ge=70, le=240, description="Resting blood pressure in mm Hg (70-240)", examples=[130])
    Cholesterol: int = Field(..., ge=80, le=650, description="Serum cholesterol in mg/dL (80-650)", examples=[240])
    FastingBS: Literal[0, 1] = Field(..., description="Fasting blood sugar > 120 mg/dl (1 = true, 0 = false)", examples=[0])
    RestingECG: Literal["Normal", "ST", "LVH"] = Field(
        ...,
        description="Normal: Normal, ST: ST-T wave abnormality, LVH: Left ventricular hypertrophy",
        examples=["Normal"]
    )
    MaxHR: int = Field(..., ge=60, le=220, description="Maximum heart rate achieved (60-220 bpm)", examples=[145])
    ExerciseAngina: Literal["Y", "N"] = Field(..., description="Exercise-induced angina: Y = Yes, N = No", examples=["N"])
    Oldpeak: float = Field(..., ge=-3.0, le=7.0, description="ST depression induced by exercise (-3.0 to 7.0 mm)", examples=[1.2])
    ST_Slope: Literal["Up", "Flat", "Down"] = Field(
        ...,
        description="Peak exercise ST slope: Up = Upsloping, Flat = Flat, Down = Downsloping",
        examples=["Flat"]
    )


class FeatureContribution(BaseModel):
    feature: str
    parent_feature: Optional[str] = None
    input_value: Any
    transformed_value: Optional[float] = None
    shap_value: float
    impact: str
    abs_impact: float


class PredictionResponse(BaseModel):
    id: Optional[str] = None
    input_features: HeartPredictionInput
    predicted_class: int = Field(..., description="0 = No Heart Disease, 1 = Heart Disease Detected")
    model_probability: float = Field(..., description="Model risk score (0.0 to 1.0)")
    risk_category: str = Field(..., description="Low Risk (<0.35), Moderate Risk (0.35-0.65), High Risk (>0.65)")
    base_value: float = Field(..., description="Baseline expected value E[f(X)]")
    feature_contributions: List[FeatureContribution]
    aggregated_contributions: List[FeatureContribution]
    top_risk_factors: List[FeatureContribution]
    top_protective_factors: List[FeatureContribution]
    natural_language_explanation: str
    model_version: str = "RandomForest-v1.0"
    created_at: Optional[str] = None
    disclaimer: str


class PredictionHistoryItem(BaseModel):
    id: str
    input_features: Dict[str, Any]
    predicted_class: int
    model_probability: float
    risk_category: str
    created_at: str
    summary: Optional[str] = None
