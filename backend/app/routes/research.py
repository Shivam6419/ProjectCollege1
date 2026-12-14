"""
Research and Explainability Benchmark Routes (/api/research)
"""
import json
from pathlib import Path
from fastapi import APIRouter, HTTPException, status
from ml.explainability.shap_engine import get_shap_engine

router = APIRouter(prefix="/research", tags=["Research"])

METRICS_PATH = Path(__file__).resolve().parent.parent.parent / "ml" / "saved_models" / "evaluation_metrics.json"
DATASET_INFO_PATH = Path(__file__).resolve().parent.parent.parent / "ml" / "dataset" / "dataset_info.json"


@router.get("/model-performance")
async def get_model_performance():
    if not METRICS_PATH.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model evaluation metrics not found. Train models first."
        )
    with open(METRICS_PATH, "r") as f:
        data = json.load(f)
    return data


@router.get("/feature-importance")
async def get_global_feature_importance():
    try:
        engine = get_shap_engine()
        return {
            "detailed": engine.global_importance,
            "aggregated": engine.aggregated_global_importance,
            "base_value": engine.base_value,
            "method": "TreeExplainer (Exact Shapley Values)",
            "model": "Random Forest Champion Ensemble"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve feature importance: {str(e)}"
        )


@router.get("/dataset-info")
async def get_dataset_info():
    if not DATASET_INFO_PATH.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset info not found."
        )
    with open(DATASET_INFO_PATH, "r") as f:
        data = json.load(f)
    return data
