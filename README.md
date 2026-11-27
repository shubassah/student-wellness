# Student Mental Wellness Score — Advanced ML Project

An educational, non-clinical machine-learning application that estimates a student's wellness score from lifestyle, social-media, and self-reported stress patterns.

> This project is for wellness insight and ML demonstration only. It is not a medical or clinical assessment and must not be used for diagnosis, triage, or high-impact decisions.

## What is included

- Reproducible Random Forest training with hyperparameter tuning
- Data validation, duplicate removal, range checks, and invalid-value handling
- Versioned model artifact with metadata, metrics, feature schema, and dataset hash
- FastAPI prediction service with Pydantic validation and rate limiting
- Model health and transparency endpoints
- Model-agnostic local explanation endpoint
- Benchmark endpoint with sample-size information
- Interactive frontend with scenario simulator, action plan, mood tracking, and accessibility-oriented safety messaging
- Personal daily/weekly planner with user-entered activities, categories, optional times, durations, notes, recurring days, and completion tracking
- Sleep planner where users enter their own bedtime and wake-up time and see a general age-based sleep-duration guide
- Self-reported stress-level indicator with practical, non-clinical guidance
- Daily energy check-in, editable starter routines, focus blocks with scheduled breaks, and one-occurrence rescheduling
- Optional browser reminders with quiet hours, weekly reflection, and local JSON backup/restore
- Automated API tests
- Docker and Docker Compose support
- Model card and evaluation outputs

## Quick start

```bash
python -m venv .venv
# Linux/macOS
source .venv/bin/activate
# Windows PowerShell: .venv\\Scripts\\Activate.ps1

pip install -r requirements.txt
python train.py
uvicorn main:app --host 0.0.0.0 --port 2200 --reload
```

Open `index.html` with VS Code Live Server. The local frontend calls `http://127.0.0.1:2200`.

After opening the results, use **My plan** to create a schedule that fits your routine. Activities can include a category, optional time and duration, a note, and recurring days; they can be edited or moved to tomorrow without changing the repeating schedule. Starter routines and focus/break blocks are optional and editable. The daily energy check-in offers gentle suggestions for adapting the day. Weekly reflections and JSON backup/restore are also available.

The stress indicator reflects only the user's self-reported answer; it is not a diagnosis or clinical stress test. Browser reminders are opt-in, respect quiet hours, and only run while the app page is open. Plans, reflections, energy and sleep settings are kept in the current browser on the current device. Exported backups may contain personal notes, so store them privately. The sleep guidance is general information, not medical advice or a diagnosis.

### Windows quick start

If the page says **Could not reach the server**, the frontend is running but the FastAPI backend is not running yet. Double-click `START_BACKEND_WINDOWS.bat` in this folder, wait until the terminal shows that Uvicorn is running, and then refresh the webpage. Keep that terminal open while using the app.

You can also start it manually from this folder:

```text
py -m pip install -r requirements.txt
py -m uvicorn main:app --host 127.0.0.1 --port 2200
```

For macOS/Linux, run `bash start_backend.sh` after installing the requirements.

The original model artifact is supported for backward compatibility. Running `python train.py` replaces it with the improved versioned bundle.

## API endpoints

- `GET /health` — service and model status
- `GET /model-info` — safe model metadata and dataset summary
- `POST /predict` — score, labeled model spread, version, and top explanations
- `POST /explain` — detailed model-associated feature explanations
- `GET /benchmark` — reference statistics for similar students
- `GET /docs` — interactive Swagger documentation

## Retraining and reports

```bash
python train.py
```

This writes:

- `Mental_Health_Model.pkl` — versioned model bundle
- `reports/evaluation.json` — test and baseline metrics
- `reports/predictions.csv` — actual values, predictions, and residuals

The training script uses a locked final test split and 5-fold randomized hyperparameter search. For a production research project, add repeated cross-validation, conformal prediction calibration, subgroup metrics, and drift monitoring.

## Tests

```bash
pytest -q
```

## Docker

```bash
docker compose up --build
```

The API will be available at `http://localhost:2200`.

## Project structure

- `train.py` — validation, feature engineering, tuning, evaluation, and artifact export
- `main.py` — FastAPI service
- `ML_Project.ipynb` — exploratory notebook and educational walkthrough
- `MODEL_CARD.md` — intended use, limitations, and safety boundaries
- `tests/` — API contract tests
- `index.html`, `style.css`, `script.js` — frontend application
- `Dockerfile`, `docker-compose.yml` — reproducible deployment
