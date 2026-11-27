import hashlib
import json
import os
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import Any, Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "Mental_Health_Model.pkl"
CSV_PATH = BASE_DIR / "Student Social Media And Mental Health Impact.csv"
TRAINED_WITH = os.getenv("MODEL_SKLEARN_VERSION", "1.9.x")

# Supports both the original Pipeline artifact and the new metadata bundle.
artifact = joblib.load(MODEL_PATH)
if isinstance(artifact, dict) and "model" in artifact:
    model = artifact["model"]
    MODEL_META = artifact.get("metadata", artifact)
else:
    model = artifact
    MODEL_META = {
        "model_name": "random_forest_legacy_artifact",
        "model_version": "legacy",
        "artifact_format": "raw_pipeline",
        "warning": "Retrain with train.py to create a versioned model bundle.",
    }

try:
    _df = pd.read_csv(CSV_PATH, encoding="latin-1")
except Exception:
    _df = None

TOP_COUNTRIES = (
    _df["Country"].value_counts().head(10).index.tolist()
    if _df is not None and "Country" in _df.columns
    else ["India", "USA", "Canada", "Australia", "UK", "Germany", "Mexico", "Turkey", "France"]
)
COUNTRY_GROUPS = TOP_COUNTRIES + ["Other"]

app = FastAPI(
    title="Student Mental Wellness API",
    version=str(MODEL_META.get("model_version", "legacy")),
    description="A non-clinical wellness insight API with model transparency endpoints.",
)

RATE_LIMIT = int(os.getenv("RATE_LIMIT", "60"))
_hits: defaultdict[str, deque[float]] = defaultdict(deque)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method != "OPTIONS":
        ip = request.headers.get("x-forwarded-for", "").split(",")[0].strip() or (
            request.client.host if request.client else "?"
        )
        now, queue = time.time(), _hits[ip]
        while queue and now - queue[0] > 60:
            queue.popleft()
        if len(queue) >= RATE_LIMIT:
            return JSONResponse(
                {"detail": "Too many requests. Please wait a minute."},
                status_code=429,
                headers={"Retry-After": "60"},
            )
        queue.append(now)
        if len(_hits) > 5000:
            _hits.clear()
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Frame-Options"] = "DENY"
    return response


ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5500,http://127.0.0.1:5500,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class StudentData(BaseModel):
    age: int = Field(..., ge=10, le=100)
    gender: Literal["Male", "Female"]
    country: str = Field(..., min_length=1, max_length=60)
    academic_level: Literal["Undergraduate", "Graduate", "High School"]
    most_used_platform: Literal[
        "Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter", "YouTube",
        "TikTok", "LINE", "KakaoTalk", "VKontakte", "WhatsApp", "WeChat"
    ]
    purpose_of_use: Literal["Networking", "Education", "Entertainment", "News"]
    avg_daily_usage_hours: float = Field(..., ge=0, le=24)
    daily_unlocks: int = Field(..., ge=0, le=1000)
    study_hours: float = Field(..., ge=0, le=24)
    physical_activity_hours: float = Field(..., ge=0, le=24)
    sleep_hours_per_night: float = Field(..., ge=0, le=24)
    stress_level: Literal["Medium", "Low", "Very High", "High"]


class Explanation(BaseModel):
    feature: str
    direction: Literal["positive", "negative", "neutral"]
    impact: float
    explanation: str


class PredictionResponse(BaseModel):
    predicted_mental_health_score: float
    low: float
    high: float
    uncertainty_type: str
    model_version: str
    explanations: list[Explanation] = []


def grouped_country(country: str) -> str:
    return country if country in TOP_COUNTRIES else "Other"


def input_frame(data: StudentData) -> pd.DataFrame:
    return pd.DataFrame([{
        "Age": data.age,
        "Gender": data.gender,
        "Country": data.country,
        "Academic_Level": data.academic_level,
        "Most_Used_Platform": data.most_used_platform,
        "Purpose_Of_Use": data.purpose_of_use,
        "Avg_Daily_Usage_Hours": data.avg_daily_usage_hours,
        "Daily_Unlocks": data.daily_unlocks,
        "Study_Hours": data.study_hours,
        "Physical_Activity_Hours": max(0.0, data.physical_activity_hours),
        "Sleep_Hours_Per_Night": data.sleep_hours_per_night,
        "Stress_Level": data.stress_level,
        "Grouped_country": grouped_country(data.country),
    }])


def predict_value(frame: pd.DataFrame) -> float:
    return float(model.predict(frame)[0])


def model_spread(frame: pd.DataFrame, score: float) -> tuple[float, float, str]:
    """Return legacy tree spread when available; label it honestly."""
    try:
        preprocessor = model[:-1]
        estimator = model[-1]
        transformed = preprocessor.transform(frame)
        trees = np.asarray([tree.predict(transformed)[0] for tree in estimator.estimators_])
        low, high = np.percentile(trees, [10, 90])
        return round(float(min(low, score)), 2), round(float(max(high, score)), 2), "random_forest_tree_spread"
    except Exception:
        return round(max(0.0, score - 1.0), 2), round(min(10.0, score + 1.0), 2), "fallback_heuristic_range"


def reference_row(frame: pd.DataFrame) -> pd.DataFrame:
    baseline = frame.copy()
    if _df is None:
        return baseline
    for col in frame.columns:
        if col not in _df.columns:
            continue
        if pd.api.types.is_numeric_dtype(_df[col]):
            baseline[col] = float(_df[col].median())
        else:
            baseline[col] = _df[col].mode(dropna=True).iloc[0]
    if "Grouped_country" in baseline:
        baseline["Grouped_country"] = grouped_country(str(baseline["Country"].iloc[0]))
    return baseline


def explain_prediction(frame: pd.DataFrame, score: float) -> list[Explanation]:
    """Model-agnostic one-at-a-time contribution approximation.

    This is deliberately described as an association-based approximation, not causality.
    """
    baseline = reference_row(frame)
    base_score = predict_value(baseline)
    labels = {
        "Sleep_Hours_Per_Night": "sleep duration",
        "Avg_Daily_Usage_Hours": "daily screen time",
        "Daily_Unlocks": "phone unlock frequency",
        "Study_Hours": "study time",
        "Physical_Activity_Hours": "physical activity",
        "Stress_Level": "stress level",
        "Academic_Level": "academic level",
        "Purpose_Of_Use": "main social-media purpose",
        "Most_Used_Platform": "most-used platform",
        "Gender": "gender",
        "Age": "age",
        "Country": "country group",
    }
    results: list[Explanation] = []
    for col, label in labels.items():
        if col not in frame.columns:
            continue
        changed = baseline.copy()
        changed[col] = frame[col].iloc[0]
        if col == "Country" and "Grouped_country" in changed:
            changed["Grouped_country"] = grouped_country(str(frame["Country"].iloc[0]))
        impact = round(predict_value(changed) - base_score, 3)
        direction = "positive" if impact > 0.03 else "negative" if impact < -0.03 else "neutral"
        results.append(Explanation(
            feature=col,
            direction=direction,
            impact=impact,
            explanation=f"{label} was associated with an estimated {abs(impact):.2f}-point "
                        f"{'higher' if impact > 0 else 'lower' if impact < 0 else 'similar'} prediction "
                        "relative to the reference profile.",
        ))
    return sorted(results, key=lambda x: abs(x.impact), reverse=True)[:5]


@app.get("/")
def greet():
    return {"status": "ok", "model_version": MODEL_META.get("model_version", "legacy")}


@app.get("/health")
def health():
    return {"status": "healthy", "model_loaded": model is not None, "model_version": MODEL_META.get("model_version", "legacy")}


@app.get("/model-info")
def model_info():
    safe_meta = {k: v for k, v in MODEL_META.items() if k not in {"model", "pipeline"}}
    safe_meta["top_countries"] = TOP_COUNTRIES
    safe_meta["data_rows"] = int(len(_df)) if _df is not None else None
    safe_meta["non_clinical_notice"] = "This is a wellness insight model, not a diagnosis or medical assessment."
    return safe_meta


@app.post("/predict", response_model=PredictionResponse)
def predict(data: StudentData):
    frame = input_frame(data)
    score = float(np.clip(predict_value(frame), 0, 10))
    low, high, uncertainty_type = model_spread(frame, score)
    return PredictionResponse(
        predicted_mental_health_score=round(score, 2),
        low=low,
        high=high,
        uncertainty_type=uncertainty_type,
        model_version=str(MODEL_META.get("model_version", "legacy")),
        explanations=explain_prediction(frame, score),
    )


@app.post("/explain")
def explain(data: StudentData):
    frame = input_frame(data)
    score = round(float(np.clip(predict_value(frame), 0, 10)), 2)
    return {
        "score": score,
        "model_version": MODEL_META.get("model_version", "legacy"),
        "method": "one-at-a-time reference-profile perturbation",
        "warning": "Explanations show model associations, not causes or medical advice.",
        "explanations": [item.model_dump() for item in explain_prediction(frame, score)],
    }


@app.get("/benchmark")
def benchmark(
    age: int = Query(..., ge=10, le=100),
    country: str = Query(..., max_length=60),
    academic_level: Literal["Undergraduate", "Graduate", "High School"] = Query(...),
):
    if _df is None:
        return {"n": 0}
    data = _df[(_df.Academic_Level == academic_level) & (_df.Age.between(age - 3, age + 3))]
    basis = f"students at your academic level, aged {age - 3} to {age + 3}"
    country_data = data[data.Country == country]
    if len(country_data) >= 15:
        data, basis = country_data, basis + f", in {country}"
    if len(data) < 15:
        data, basis = _df[_df.Academic_Level == academic_level], "students at your academic level"
    cols = {
        "score": "Mental_Health_Score", "sleep": "Sleep_Hours_Per_Night",
        "screen": "Avg_Daily_Usage_Hours", "activity": "Physical_Activity_Hours",
        "study": "Study_Hours", "unlocks": "Daily_Unlocks",
    }
    return {"n": int(len(data)), "basis": basis, "model_version": MODEL_META.get("model_version", "legacy"),
            **{key: round(float(data[col].mean()), 2) for key, col in cols.items()}}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "2200")), reload=False)
