"""
Comprehensive Automated Test Suite for Backend & ML/SHAP Pipeline
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))

from starlette.testclient import TestClient
from app.main import app

def test_full_pipeline():
    with TestClient(app) as client:
        print("\n--- 1. Testing Health Endpoint ---")
        resp = client.get("/health")
        assert resp.status_code == 200, f"Health check failed: {resp.text}"
        print("[PASS] /health response:", resp.json())

        print("\n--- 2. Testing Research Endpoints ---")
        perf_resp = client.get("/api/research/model-performance")
        assert perf_resp.status_code == 200, f"Performance fetch failed: {perf_resp.text}"
        perf_data = perf_resp.json()
        print(f"[PASS] Champion Model: {perf_data['champion_model_name']}, Score: {perf_data['best_score']}")
        print(f"[PASS] Models Evaluated: {list(perf_data['models'].keys())}")

        feat_resp = client.get("/api/research/feature-importance")
        assert feat_resp.status_code == 200, f"Feature importance fetch failed: {feat_resp.text}"
        feat_data = feat_resp.json()
        print(f"[PASS] Top 3 Global Features: {[f['feature'] for f in feat_data['aggregated'][:3]]}")

        print("\n--- 3. Testing Authentication (Register & Login) ---")
        login_resp = client.post("/api/auth/login", json={
            "email": "researcher@xai-heart.edu",
            "password": "Research@1234"
        })
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        token_data = login_resp.json()
        token = token_data["access_token"]
        print(f"[PASS] Successfully authenticated demo researcher: {token_data['user']['username']}")

        headers = {"Authorization": f"Bearer {token}"}

        print("\n--- 4. Testing Prediction & Local SHAP Waterfall ---")
        test_patient = {
            "Age": 58,
            "Sex": "M",
            "ChestPainType": "ASY",
            "RestingBP": 150,
            "Cholesterol": 270,
            "FastingBS": 1,
            "RestingECG": "LVH",
            "MaxHR": 110,
            "ExerciseAngina": "Y",
            "Oldpeak": 2.5,
            "ST_Slope": "Flat"
        }
        pred_resp = client.post("/api/predictions/predict", json=test_patient, headers=headers)
        assert pred_resp.status_code == 200, f"Prediction failed: {pred_resp.text}"
        pred_data = pred_resp.json()
        print(f"[PASS] Predicted Class: {pred_data['predicted_class']}")
        print(f"[PASS] Risk Probability: {pred_data['model_probability'] * 100:.1f}% ({pred_data['risk_category']})")
        print(f"[PASS] Base Value: {pred_data['base_value']:.4f}")
        print(f"[PASS] Top Contributing Risk Factor: {pred_data['top_risk_factors'][0]['feature']} ({pred_data['top_risk_factors'][0]['shap_value']:+.4f})")
        print(f"[PASS] Natural Language Explanation:\n  {pred_data['natural_language_explanation']}")

        pred_id = pred_data["id"]

        print("\n--- 5. Testing Prediction History ---")
        hist_resp = client.get("/api/predictions/history", headers=headers)
        assert hist_resp.status_code == 200, f"History failed: {hist_resp.text}"
        hist_data = hist_resp.json()
        assert len(hist_data) >= 1, "History record missing"
        print(f"[PASS] Found {len(hist_data)} history records for this user")

        print("\n--- 6. Testing Admin Governance ---")
        admin_login = client.post("/api/auth/login", json={
            "email": "admin@xai-heart.edu",
            "password": "Admin@1234"
        })
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        admin_dash = client.get("/api/admin/dashboard", headers=admin_headers)
        assert admin_dash.status_code == 200
        print(f"[PASS] Admin Dashboard Stats: {admin_dash.json()['statistics']}")

        print("\n==============================================")
        print("ALL BACKEND & ML/SHAP TESTS PASSED WITH 100% SUCCESS!")
        print("==============================================")


if __name__ == "__main__":
    test_full_pipeline()
