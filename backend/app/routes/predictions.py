"""
Predictions and SHAP Inference Routes (/api/predictions)
"""
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, status, Depends
from app.schemas.prediction import (
    HeartPredictionInput,
    PredictionResponse,
    PredictionHistoryItem
)
from app.core.security import get_current_user
from app.database.connection import db_service
from ml.explainability.shap_engine import get_shap_engine

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/predict", response_model=PredictionResponse)
async def predict_heart_risk(
    payload: HeartPredictionInput,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    try:
        engine = get_shap_engine()
        raw_dict = payload.model_dump()
        explanation = engine.explain_instance(raw_dict)

        # Build prediction record for database persistence
        pred_record = {
            "user_id": current_user["id"],
            "input_features": raw_dict,
            "predicted_class": explanation["predicted_class"],
            "model_probability": explanation["model_probability"],
            "risk_category": explanation["risk_category"],
            "model_version": "RandomForest-v1.0",
            "shap_explanation": {
                "base_value": explanation["base_value"],
                "feature_contributions": explanation["feature_contributions"],
                "aggregated_contributions": explanation["aggregated_contributions"],
                "top_risk_factors": explanation["top_risk_factors"],
                "top_protective_factors": explanation["top_protective_factors"],
                "natural_language_explanation": explanation["natural_language_explanation"]
            },
            "disclaimer": explanation["disclaimer"]
        }

        saved_record = db_service.save_prediction(pred_record)

        return PredictionResponse(
            id=saved_record["id"],
            input_features=payload,
            predicted_class=explanation["predicted_class"],
            model_probability=explanation["model_probability"],
            risk_category=explanation["risk_category"],
            base_value=explanation["base_value"],
            feature_contributions=explanation["feature_contributions"],
            aggregated_contributions=explanation["aggregated_contributions"],
            top_risk_factors=explanation["top_risk_factors"],
            top_protective_factors=explanation["top_protective_factors"],
            natural_language_explanation=explanation["natural_language_explanation"],
            model_version="RandomForest-v1.0",
            created_at=saved_record.get("created_at"),
            disclaimer=explanation["disclaimer"]
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference execution failed: {str(e)}"
        )


@router.get("/history", response_model=List[PredictionHistoryItem])
async def get_user_prediction_history(current_user: Dict[str, Any] = Depends(get_current_user)):
    records = db_service.get_predictions_by_user(current_user["id"])
    history_items = []
    for r in records:
        summary_text = (
            r.get("shap_explanation", {}).get("natural_language_explanation", "")[:120] + "..."
            if r.get("shap_explanation") else None
        )
        history_items.append(
            PredictionHistoryItem(
                id=r["id"],
                input_features=r.get("input_features", {}),
                predicted_class=r.get("predicted_class", 0),
                model_probability=r.get("model_probability", 0.0),
                risk_category=r.get("risk_category", "Unknown"),
                created_at=r.get("created_at", ""),
                summary=summary_text
            )
        )
    return history_items


@router.get("/{prediction_id}", response_model=PredictionResponse)
async def get_prediction_detail(
    prediction_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    record = db_service.get_prediction_by_id(prediction_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prediction record not found."
        )

    # Privacy guard: Ensure user owns record or is admin
    if record.get("user_id") != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: you do not have permission to view this prediction record."
        )

    shap_data = record.get("shap_explanation", {})
    return PredictionResponse(
        id=record["id"],
        input_features=HeartPredictionInput(**record.get("input_features", {})),
        predicted_class=record.get("predicted_class", 0),
        model_probability=record.get("model_probability", 0.0),
        risk_category=record.get("risk_category", "Unknown"),
        base_value=shap_data.get("base_value", 0.5),
        feature_contributions=shap_data.get("feature_contributions", []),
        aggregated_contributions=shap_data.get("aggregated_contributions", []),
        top_risk_factors=shap_data.get("top_risk_factors", []),
        top_protective_factors=shap_data.get("top_protective_factors", []),
        natural_language_explanation=shap_data.get("natural_language_explanation", ""),
        model_version=record.get("model_version", "RandomForest-v1.0"),
        created_at=record.get("created_at"),
        disclaimer=record.get("disclaimer", "Educational prototype.")
    )


@router.delete("/{prediction_id}")
async def delete_prediction_record(
    prediction_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    record = db_service.get_prediction_by_id(prediction_id)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Prediction record not found."
        )

    if record.get("user_id") != current_user["id"] and current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: you can only delete your own prediction records."
        )

    success = db_service.delete_prediction(prediction_id, record["user_id"])
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete prediction record."
        )

    return {"message": "Prediction record deleted successfully.", "id": prediction_id}
