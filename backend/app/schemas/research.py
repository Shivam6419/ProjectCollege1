"""
Research and Benchmark Pydantic Schemas
"""
from typing import Dict, Any, List, Optional
from pydantic import BaseModel


class MetricValues(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float


class ModelBenchmarkInfo(BaseModel):
    name: str
    test_metrics: MetricValues
    cv_metrics: Dict[str, float]
    confusion_matrix: List[List[int]]
    roc_curve: List[Dict[str, float]]
    sample_counts: Dict[str, int]


class ResearchDashboardResponse(BaseModel):
    champion_model_name: str
    best_score: float
    dataset_name: str
    total_records: int
    train_records: int
    test_records: int
    models: Dict[str, ModelBenchmarkInfo]
    feature_names: List[str]
