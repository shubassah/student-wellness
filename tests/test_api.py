import os
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

pytest.importorskip("sklearn")
from fastapi.testclient import TestClient  # noqa: E402

os.environ.setdefault("ALLOWED_ORIGINS", "http://testserver")
from main import app  # noqa: E402

client = TestClient(app)

PAYLOAD = {
    "age": 21,
    "gender": "Female",
    "country": "India",
    "academic_level": "Undergraduate",
    "most_used_platform": "Instagram",
    "purpose_of_use": "Education",
    "avg_daily_usage_hours": 4.0,
    "daily_unlocks": 80,
    "study_hours": 4.0,
    "physical_activity_hours": 1.0,
    "sleep_hours_per_night": 7.0,
    "stress_level": "Medium",
}


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["model_loaded"] is True


def test_model_info_endpoint():
    response = client.get("/model-info")
    assert response.status_code == 200
    assert "model_version" in response.json()
    assert "non_clinical_notice" in response.json()


def test_prediction_contract():
    response = client.post("/predict", json=PAYLOAD)
    assert response.status_code == 200
    body = response.json()
    assert 0 <= body["predicted_mental_health_score"] <= 10
    assert body["low"] <= body["high"]
    assert body["uncertainty_type"]
    assert isinstance(body["explanations"], list)


def test_invalid_input_is_rejected():
    invalid = {**PAYLOAD, "sleep_hours_per_night": 99}
    assert client.post("/predict", json=invalid).status_code == 422
