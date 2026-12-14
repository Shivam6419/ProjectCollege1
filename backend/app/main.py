"""
Explainable AI Heart Disease Risk Prediction System - FastAPI Application Entrypoint
"""
import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

# Ensure backend directory is in path
backend_dir = Path(__file__).resolve().parent.parent
frontend_dist = backend_dir.parent / "frontend" / "dist"
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.core.config import settings
from app.database.connection import seed_default_accounts
from app.routes.auth import router as auth_router
from app.routes.predictions import router as predictions_router
from app.routes.research import router as research_router
from app.routes.admin import router as admin_router
from ml.explainability.shap_engine import get_shap_engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=" * 60)
    print(f"[*] Starting {settings.PROJECT_NAME} (v{settings.VERSION})")
    print("=" * 60)
    # Seed default user accounts if needed
    seed_default_accounts()
    # Preload and warm up SHAP TreeExplainer
    try:
        engine = get_shap_engine()
        print(f"[+] SHAP Explainer Engine warmed up. Base Value: {engine.base_value:.4f}")
    except Exception as e:
        print(f"[-] SHAP Engine warning on startup: {e}")
    yield
    print("[*] Shutting down application gracefully.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Full-Stack Educational Research Platform for Early Heart Disease Risk Prediction "
        "powered by Machine Learning and SHapley Additive exPlanations (SHAP)."
    ),
    version=settings.VERSION,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(predictions_router, prefix=settings.API_V1_STR)
app.include_router(research_router, prefix=settings.API_V1_STR)
app.include_router(admin_router, prefix=settings.API_V1_STR)


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "api": "operational",
        "engine": "RandomForest + SHAP TreeExplainer"
    }


# Serve React Frontend SPA if built
if frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=str(frontend_dist / "assets")), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path.startswith("api") or full_path in ["docs", "redoc", "openapi.json", "health"]:
            raise HTTPException(status_code=404, detail="Not Found")
        file_path = frontend_dist / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")
else:
    @app.get("/", tags=["Health"])
    async def root():
        return {
            "project": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "status": "online",
            "docs_url": "/docs",
            "disclaimer": "Educational research prototype. Not a certified clinical medical device."
        }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
