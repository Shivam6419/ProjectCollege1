# Explainable AI-Based Early Heart Disease Risk Prediction System

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![SHAP](https://img.shields.io/badge/Explainable%20AI-SHAP%20TreeExplainer-ff69b4.svg?style=flat)](https://shap.readthedocs.io)
[![Scikit-Learn](https://img.shields.io/badge/ML-Random%20Forest%20Ensemble-F7931E.svg?style=flat&logo=scikit-learn)](https://scikit-learn.org)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248.svg?style=flat&logo=mongodb)](https://www.mongodb.com)

An end-to-end clinical decision support prototype developed for **B.Tech Computer Science & Engineering Final-Year Academic Evaluation**. This project integrates multi-model supervised machine learning with game-theoretic **SHAP (SHapley Additive exPlanations)** to deliver high predictive accuracy alongside transparent, patient-level waterfall decompositions.

---

## 1. Research Background & Objectives

Cardiovascular diseases (CVDs) are the leading cause of global mortality. While modern machine learning algorithms achieve high diagnostic classification metrics, their deployment in clinical settings is hindered by the **"black-box" dilemma**—the inability of practitioners to interrogate the underlying decision logic.

### Core Objectives:
1. **Early Predictive Risk Assessment:** Estimate individualized heart disease risk from 11 non-invasive clinical diagnostic features.
2. **Explainable AI (XAI) Attribution:** Compute local Shapley values via `shap.TreeExplainer` to demonstrate which specific physiological factors increased or mitigated the estimated risk.
3. **Clinical Translation:** Convert mathematical attribution vectors into natural language summaries accessible to patients and clinicians.
4. **Model Governance & Reproducibility:** Prevent data leakage via stratified pipelines and benchmark four candidate algorithms (Logistic Regression, Decision Trees, Random Forest, and XGBoost).

> **Important Medical Disclaimer:** This software is an educational engineering research prototype. It is NOT a certified medical diagnostic device. It should never be used as a substitute for professional medical consultation or clinical diagnosis.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend: React.js + Vite + Tailwind CSS"]
        UI_Landing["Landing Page & Research Abstract"]
        UI_Auth["JWT Auth (Register, Login, Role Guards)"]
        UI_Dashboard["Clinical Dashboard & Global KPIs"]
        UI_Form["11-Parameter Risk Assessment Form"]
        UI_Result["Prediction Results & Interactive SHAP Waterfall"]
        UI_History["Prediction History & Audit Logs"]
        UI_Research["Research Portal (ROC, Confusion Matrix, Benchmarks)"]
        UI_Admin["Governance Portal (User Management & Telemetry)"]
    end

    subgraph API_Gateway ["FastAPI REST API Backend"]
        Auth_MW["JWT Authentication & RBAC Middleware"]
        Route_Auth["/api/auth (Login, Register, Profile)"]
        Route_Predict["/api/predictions (Inference & Local SHAP)"]
        Route_Research["/api/research (Evaluation Metrics & Dataset Specs)"]
        Route_Admin["/api/admin (Platform Stats & User Registry)"]
    end

    subgraph ML_Engine ["Machine Learning & XAI Subsystem"]
        Pipeline["Leakage-Free Preprocessing (StandardScaler, OneHotEncoder)"]
        Models["Champion Random Forest Ensemble (89.7% Acc, 0.934 AUC)"]
        SHAP["SHAP TreeExplainer & Local Waterfall Generator"]
    end

    subgraph Data_Storage ["Persistence: MongoDB / Resilient Local Store"]
        Coll_Users[("users")]
        Coll_Predictions[("predictions")]
        Coll_Metadata[("model_metadata")]
    end

    Client -->|HTTPS REST API| API_Gateway
    API_Gateway --> Auth_MW
    Auth_MW --> Route_Auth
    Auth_MW --> Route_Predict
    Auth_MW --> Route_Research
    Auth_MW --> Route_Admin

    Route_Predict --> Pipeline
    Pipeline --> Models
    Models --> SHAP
    SHAP -->|Risk Probability + SHAP Vectors| Route_Predict

    Route_Auth --> Coll_Users
    Route_Predict --> Coll_Predictions
    Route_Admin --> Coll_Users
    Route_Admin --> Coll_Predictions
```

---

## 3. Dataset Provenance & Clinical Features

The system is trained on the comprehensive **UCI Heart Disease Federation Dataset** (918 patient observations) compiled from 5 international clinical cardiovascular cohorts (Cleveland Clinic, Hungarian Institute of Cardiology, University Hospital of Zurich, University Hospital of Basel, and Long Beach VA Medical Center).

| # | Feature Key | Clinical Interpretation | Permissible Domain | Unit / Encoding |
|---|-------------|-------------------------|--------------------|-----------------|
| 1 | `Age` | Chronological Age | 20 – 100 | Years |
| 2 | `Sex` | Biological Sex | `M`, `F` | Male / Female |
| 3 | `ChestPainType` | Anginal Pain Classification | `TA`, `ATA`, `NAP`, `ASY` | Typical, Atypical, Non-Anginal, Asymptomatic |
| 4 | `RestingBP` | Resting Systemic Blood Pressure | 70 – 240 | mm Hg |
| 5 | `Cholesterol` | Serum Lipid Cholesterol | 80 – 650 | mg/dL (zeros imputed via median) |
| 6 | `FastingBS` | Fasting Blood Sugar > 120 mg/dL | `0`, `1` | Normal (0), Elevated (1) |
| 7 | `RestingECG` | Resting Electrocardiogram | `Normal`, `ST`, `LVH` | Normal, ST-T Abnormality, Hypertrophy |
| 8 | `MaxHR` | Max Heart Rate Achieved | 60 – 220 | Beats Per Minute (bpm) |
| 9 | `ExerciseAngina` | Exercise-Induced Angina | `Y`, `N` | Yes / No |
| 10 | `Oldpeak` | ST Depression Induced by Stress | -3.0 – 7.0 | mm (relative to baseline) |
| 11 | `ST_Slope` | Slope of Peak Exercise ST Segment | `Up`, `Flat`, `Down` | Upsloping, Flat, Downsloping |
| **Label** | `HeartDisease` | Diagnostic Target Status | `0`, `1` | 0: Normal / Negative, 1: Disease Detected |

---

## 4. Explainable AI: The SHAP Mathematical Formulation

Unlike black-box models that output uninterpretable probabilities, this system computes **exact Shapley values** derived from cooperative game theory:

$$\phi_i(x) = \sum_{S \subseteq F \setminus \{i\}} \frac{|S|!(|F| - |S| - 1)!}{|F|!} \left[ f(S \cup \{i\}) - f(S) \right]$$

### The Efficiency & Local Accuracy Property:
For every individual prediction $x$, the sum of all local feature attributions $\phi_i(x)$ plus the baseline expected value $\phi_0 = \mathbb{E}[f(X)]$ **exactly equals** the predicted model probability $f(x)$:

$$f(x) = \phi_0 + \sum_{i=1}^{M} \phi_i(x)$$

- **Baseline Expected Risk $\phi_0$:** $55.12\%$ (average risk across baseline cohort).
- **Positive SHAP Values ($\phi_i > 0$):** Push patient risk **higher** (rendered in rose/red).
- **Negative SHAP Values ($\phi_i < 0$):** Mitigate patient risk **lower** (rendered in teal/green).

---

## 5. Empirical Model Benchmarks & Results

All models were evaluated using **Stratified 5-Fold Cross-Validation** on training data ($N = 734$) and strictly validated on a held-out test cohort ($N = 184$):

| Machine Learning Model | Test Accuracy | Precision | Recall (Sensitivity) | F1-Score | ROC-AUC | Status |
|------------------------|---------------|-----------|----------------------|----------|---------|--------|
| **Random Forest** | **89.67%** | **87.50%** | **91.18%** | **90.73%** | **0.9336** | **Champion Selected** |
| **Logistic Regression** | 89.13% | 89.42% | 91.18% | 90.29% | 0.9329 | Benchmarked |
| **XGBoost Classifier** | 86.41% | 88.12% | 87.25% | 87.68% | 0.9191 | Benchmarked |
| **Decision Tree** | 80.43% | 82.35% | 82.35% | 82.35% | 0.8632 | Baseline |

### Confusion Matrix (Random Forest Champion, N = 184):
- **True Negatives (TN):** 72
- **False Positives (FP):** 10 (Type I Error)
- **False Negatives (FN):** 9 (Type II Error)
- **True Positives (TP):** 93
- **Diagnostic Specificity:** $87.8\%$
- **Diagnostic Sensitivity:** $91.2\%$

Generated publication-quality figures are stored in `backend/ml/evaluation/`:
- `roc_curves_comparison.png`
- `confusion_matrix_champion.png`
- `models_benchmark_bar.png`
- `global_shap_bar.png`

---

## 6. Project Directory Structure

```
project/
├── backend/
│   ├── app/
│   │   ├── core/               # App configuration, JWT security, password hashing
│   │   ├── database/           # PyMongo integration with resilient local fallback
│   │   ├── models/             # Data domain models
│   │   ├── routes/             # REST endpoints (auth, predictions, research, admin)
│   │   ├── schemas/            # Strict Pydantic v2 schemas and validation
│   │   └── main.py             # FastAPI entrypoint & SPA static asset mount
│   ├── ml/
│   │   ├── dataset/            # UCI heart dataset (918 rows) & schema metadata
│   │   ├── preprocessing/      # Clinical imputer & ColumnTransformer
│   │   ├── training/           # Multi-model cross-validation training script
│   │   ├── evaluation/         # Academic chart generators (ROC, Confusion Matrix)
│   │   ├── explainability/     # SHAP TreeExplainer & natural language generator
│   │   └── saved_models/       # Serialized .joblib artifacts & evaluation_metrics.json
│   ├── requirements.txt        # Python backend dependencies
│   ├── test_backend.py         # End-to-end automated test suite
│   ├── .env.example
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/         # Navbar, Sidebar, SHAPWaterfallChart, ProtectedRoute
│   │   ├── context/            # AuthContext (JWT management & profile state)
│   │   ├── layouts/            # DashboardLayout
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Form, Result, History, Research, Admin
│   │   ├── services/           # Axios REST API client with interceptors
│   │   ├── App.jsx             # React Router DOM configuration
│   │   ├── index.css           # Tailwind CSS directives & clinical theme
│   │   └── main.jsx            # React root mount
│   ├── package.json
│   ├── vite.config.js          # Vite config with backend proxy
│   └── tailwind.config.js      # Healthcare color palette configuration
│
└── README.md                   # Complete academic documentation & viva guide
```

---

## 7. Quick Start & Execution Guide

### Prerequisites
- Python 3.10+ (Tested on Python 3.14 / macOS arm64)
- Node.js 18+ and npm
- (Optional) Local MongoDB or MongoDB Atlas URI (automatic fallback is included)

### Step 1: Clone and Setup Backend
```bash
# Navigate to backend
cd backend

# Install dependencies
pip install -r requirements.txt

# Run model training and SHAP explainer calibration (if not already trained)
python ml/training/train.py

# Verify system integrity with the automated test suite
python test_backend.py
```

### Step 2: Build or Run Frontend
```bash
# Navigate to frontend
cd ../frontend

# Install dependencies
npm install

# Build production bundle
npm run build
```

### Step 3: Launch Unified Application
Because FastAPI is configured with static SPA mounting, a single command runs both the frontend and backend:

```bash
cd ..
PYTHONPATH=backend python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Open your browser at: **[http://localhost:8000](http://localhost:8000)**

*(Alternatively, for frontend hot-module reloading during development: run `npm run dev` in `frontend/` and access `http://localhost:5173`).*

---

## 8. Default Pre-Seeded Academic Accounts

For convenience during project evaluation and live demonstration, two pre-configured accounts are seeded automatically:

| Role | Email Address | Password | Privileges |
|------|---------------|----------|------------|
| **Demo Researcher** | `researcher@xai-heart.edu` | `Research@1234` | Full risk assessment, SHAP waterfalls, personal history |
| **Administrator** | `admin@xai-heart.edu` | `Admin@1234` | Governance portal, user management, system telemetry |

*Tip: The login page includes one-click "Quick-Fill" buttons for both roles.*

---

## 9. Interactive API Documentation (Swagger)

FastAPI automatically generates interactive OpenAPI/Swagger documentation. While the backend server is running, visit:
- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

### Key REST Endpoints:
- `POST /api/auth/register` - Create research account
- `POST /api/auth/login` - Authenticate & obtain JWT Bearer Token
- `GET  /api/auth/profile` - Current user details
- `POST /api/predictions/predict` - Real-time risk estimation & local SHAP waterfall
- `GET  /api/predictions/history` - User's previous risk assessments
- `GET  /api/predictions/{id}` - Detailed assessment record with SHAP explanation
- `DELETE /api/predictions/{id}` - Delete specific assessment record
- `GET  /api/research/model-performance` - Empirical benchmark metrics & ROC curves
- `GET  /api/research/feature-importance` - Global mean absolute SHAP rankings
- `GET  /api/research/dataset-info` - Dataset schema and clinical ranges
- `GET  /api/admin/dashboard` - Platform statistics & database telemetry (Admin only)
- `GET  /api/admin/users` - Registered user roster (Admin only)

---

## 10. Final-Year Academic Viva & Defense Talking Points

When presenting this project to your thesis committee or external examiner:

1. **Why SHAP over LIME?**  
   *Answer:* LIME approximates local models using perturbation sampling, which can produce unstable or contradictory explanations for identical inputs. In contrast, SHAP provides **theoretically unique** additive feature attributions satisfying efficiency, symmetry, dummy, and additivity axioms derived from game theory.
2. **How is data leakage prevented?**  
   *Answer:* The train-test split ($80/20$) is performed **before** any preprocessing. The `ClinicalImputer` computes medians exclusively from the training split, and the `OneHotEncoder` and `StandardScaler` are fitted strictly on `X_train`, then applied to `X_test` and new inference instances.
3. **What is TreeExplainer's complexity advantage?**  
   *Answer:* Calculating exact Shapley values naively requires exponential time $\mathcal{O}(2^M)$. Lundberg et al.'s TreeExplainer algorithm reduces this to polynomial time $\mathcal{O}(TLD^2)$ (where $T$ is trees, $L$ is leaves, $D$ is max depth), making sub-second real-time inference explanations possible on a web server.
4. **Does SHAP prove medical causation?**  
   *Answer:* No. SHAP measures the statistical contribution of a feature to the model's mathematical output function. It reflects correlation and learned ensemble heuristics within the cohort, not physiological biological causality. The application clearly highlights this distinction in its disclaimers.

---

## 11. Authors & License

- **Developer / Researcher:** B.Tech Computer Science & Engineering Candidate (7th Semester)
- **Project Domain:** Healthcare Machine Learning, Explainable AI (XAI), Full-Stack Systems
- **License:** Open Academic Educational Research (MIT License)
