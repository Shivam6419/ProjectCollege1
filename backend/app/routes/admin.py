"""
Administrator Governance Routes (/api/admin)
"""
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from app.core.security import get_current_admin
from app.database.connection import db_service
from ml.explainability.shap_engine import get_shap_engine

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard")
async def get_admin_dashboard(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    total_users = db_service.count_users()
    total_predictions = db_service.count_predictions()
    recent_predictions = db_service.list_recent_predictions(limit=10)

    engine = get_shap_engine()

    return {
        "status": "healthy",
        "database": {
            "is_mongodb_connected": db_service.is_mongodb_connected,
            "mode": "MongoDB Live Cluster" if db_service.is_mongodb_connected else "Persistent Resilient Storage"
        },
        "statistics": {
            "total_registered_users": total_users,
            "total_predictions_performed": total_predictions
        },
        "active_model": {
            "name": "Random Forest Classifier",
            "version": "v1.0.0",
            "base_value": engine.base_value,
            "feature_count": len(engine.feature_names)
        },
        "recent_activity": recent_predictions
    }


@router.get("/users")
async def get_admin_users(current_admin: Dict[str, Any] = Depends(get_current_admin)):
    users = db_service.list_all_users()
    return {"users": users, "total": len(users)}
