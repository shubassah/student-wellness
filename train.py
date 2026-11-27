"""Reproducible training pipeline for the Student Mental Health project.

Run:
    python train.py

Outputs:
    Mental_Health_Model.pkl
    reports/evaluation.json
    reports/predictions.csv
"""
from __future__ import annotations

import hashlib
import json
import platform
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import RandomizedSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, OrdinalEncoder, StandardScaler

BASE = Path(__file__).resolve().parent
DATA_PATH = BASE / "Student Social Media And Mental Health Impact.csv"
MODEL_PATH = BASE / "Mental_Health_Model.pkl"
REPORT_DIR = BASE / "reports"
REPORT_DIR.mkdir(exist_ok=True)
RANDOM_STATE = 42


def validate_data(df: pd.DataFrame) -> pd.DataFrame:
    required = {
        "Age", "Gender", "Country", "Academic_Level", "Most_Used_Platform",
        "Purpose_Of_Use", "Avg_Daily_Usage_Hours", "Daily_Unlocks", "Study_Hours",
        "Physical_Activity_Hours", "Sleep_Hours_Per_Night", "Stress_Level", "Mental_Health_Score",
    }
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")
    if df.duplicated().sum():
        df = df.drop_duplicates().copy()
    if df["Mental_Health_Score"].isna().any():
        raise ValueError("Target contains missing values")
    # The supplied dataset contains a small number of negative activity values.
    # Treat them as invalid measurements and clip them to the physical lower bound.
    df["Physical_Activity_Hours"] = df["Physical_Activity_Hours"].clip(lower=0)
    if not df["Mental_Health_Score"].between(0, 10).all():
        raise ValueError("Mental_Health_Score must be between 0 and 10")
    numeric_ranges = {
        "Age": (10, 100), "Avg_Daily_Usage_Hours": (0, 24), "Daily_Unlocks": (0, 1000),
        "Study_Hours": (0, 24), "Physical_Activity_Hours": (0, 24),
        "Sleep_Hours_Per_Night": (0, 24),
    }
    for col, (low, high) in numeric_ranges.items():
        if not df[col].between(low, high).all():
            raise ValueError(f"{col} contains values outside [{low}, {high}]")
    return df


def add_features(df: pd.DataFrame, top_countries: list[str]) -> pd.DataFrame:
    out = df.copy()
    out["Physical_Activity_Hours"] = out["Physical_Activity_Hours"].clip(lower=0)
    out["Grouped_country"] = out["Country"].where(out["Country"].isin(top_countries), "Other")
    return out


def metrics(y_true, pred) -> dict[str, float]:
    return {
        "r2": round(float(r2_score(y_true, pred)), 6),
        "mae": round(float(mean_absolute_error(y_true, pred)), 6),
        "rmse": round(float(np.sqrt(mean_squared_error(y_true, pred))), 6),
    }


def main() -> None:
    df = validate_data(pd.read_csv(DATA_PATH, encoding="latin-1"))
    top_countries = df["Country"].value_counts().head(10).index.tolist()
    df = add_features(df, top_countries)

    skewed = ["Study_Hours"]
    numeric = ["Age", "Avg_Daily_Usage_Hours", "Daily_Unlocks", "Physical_Activity_Hours", "Sleep_Hours_Per_Night"]
    ordinal = ["Stress_Level"]
    nominal = ["Gender", "Academic_Level", "Most_Used_Platform", "Purpose_Of_Use", "Grouped_country"]
    features = skewed + numeric + ordinal + nominal
    X, y = df[features], df["Mental_Health_Score"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=RANDOM_STATE)

    preprocess = ColumnTransformer([
        ("skewed", Pipeline([("log", FunctionTransformer(np.log1p)), ("scale", StandardScaler())]), skewed),
        ("numeric", Pipeline([("scale", StandardScaler())]), numeric),
        ("ordinal", OrdinalEncoder(categories=[["Low", "Medium", "High", "Very High"]]), ordinal),
        ("nominal", OneHotEncoder(handle_unknown="ignore"), nominal),
    ])
    base = Pipeline([("preprocessor", preprocess), ("regressor", RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=-1))])
    search = RandomizedSearchCV(
        base,
        {
            "regressor__n_estimators": [200, 400, 600],
            "regressor__max_depth": [None, 8, 12, 20],
            "regressor__min_samples_split": [2, 5, 10],
            "regressor__min_samples_leaf": [1, 2, 4],
            "regressor__max_features": ["sqrt", 0.7, 1.0],
        },
        n_iter=20, cv=5, scoring="neg_mean_absolute_error", random_state=RANDOM_STATE, n_jobs=-1,
    )
    search.fit(X_train, y_train)
    best = search.best_estimator_
    pred = best.predict(X_test)
    baseline = np.repeat(float(y_train.mean()), len(y_test))

    predictions = pd.DataFrame({"actual": y_test.values, "predicted": pred, "residual": y_test.values - pred})
    predictions.to_csv(REPORT_DIR / "predictions.csv", index=False)
    report = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "rows_after_validation": int(len(df)),
        "features": features,
        "top_countries": top_countries,
        "best_params": search.best_params_,
        "test_metrics": metrics(y_test, pred),
        "baseline_metrics": metrics(y_test, baseline),
        "sklearn_version": sklearn.__version__,
        "python_version": platform.python_version(),
    }
    (REPORT_DIR / "evaluation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    data_hash = hashlib.sha256(DATA_PATH.read_bytes()).hexdigest()
    metadata = {
        "model_name": "random_forest_tuned",
        "model_version": "2.0.0",
        "artifact_format": "versioned_bundle",
        "trained_at": report["trained_at"],
        "data_sha256": data_hash,
        "features": features,
        "top_countries": top_countries,
        "best_params": search.best_params_,
        "test_metrics": report["test_metrics"],
        "baseline_metrics": report["baseline_metrics"],
        "sklearn_version": sklearn.__version__,
        "non_clinical_notice": "Wellness insight only; not a diagnosis or medical assessment.",
    }
    joblib.dump({"model": best, "metadata": metadata}, MODEL_PATH)
    print(json.dumps({"saved": str(MODEL_PATH), "metrics": report["test_metrics"], "metadata": metadata}, indent=2))


if __name__ == "__main__":
    main()
