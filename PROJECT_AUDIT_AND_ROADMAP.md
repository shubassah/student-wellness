# Student Mental Health Score — Project Audit and Advanced Roadmap

## Executive assessment

This is already a solid end-to-end portfolio project: it includes a notebook, a reusable preprocessing/model pipeline, a FastAPI backend, request validation, rate limiting, a frontend wizard, a benchmark endpoint, a what-if simulator, local progress tracking, and safety messaging.

The biggest opportunity is not adding more UI widgets. The project will become advanced when it demonstrates trustworthy ML: stronger evaluation, calibrated uncertainty, explainability, subgroup/fairness analysis, reproducible training, monitoring, and a clear boundary between wellness insight and clinical diagnosis.

## Important findings from the current project

1. **The tuned model is not the model being saved.** The notebook fits `random_search`, assigns `rf_best_pipeline = random_search.best_estimator_`, but saves `rf_pipeline` in the final cell. The API therefore loads the default Random Forest, not the tuned model.
2. **The dataset contains 2 duplicate rows.** The notebook says there are zero duplicates, so the notebook output is stale or was produced before the final CSV state.
3. **There are 10 negative physical-activity values.** The notebook clips them to zero, but this cleaning step must be guaranteed to run every time before training and documented as a data-quality correction.
4. **The dataset has only 5,000 rows and 111 countries, many represented by one or a few observations.** Grouping rare countries is sensible, but country effects should be stress-tested with grouped/stratified validation and subgroup sample-size warnings.
5. **The score is observational/self-reported and should not be described as a mental-health diagnosis or causal assessment.** High correlation with stress and lifestyle variables is useful for wellness guidance, but it does not prove that changing one variable will cause the score to improve.
6. **The API's `low`/`high` values are the 10th/90th percentiles of Random Forest tree predictions.** This is model spread, not a calibrated prediction interval. It should be renamed and replaced with conformal prediction or another validated interval method.
7. **Evaluation is based mainly on one random train/test split.** Add repeated cross-validation, a locked final test set, confidence intervals for metrics, and error analysis.
8. **The frontend displays percentile language based on a hardcoded list.** Compute the reference distribution from the training data and return the percentile/band definition from the backend or a versioned model artifact.

## Priority 1 — Correctness and scientific quality

### A. Fix model versioning and reproducibility

- Save `random_search.best_estimator_`, not `rf_pipeline`.
- Save a model bundle containing the pipeline, feature schema, training-data hash, training date, library versions, metrics, and model version.
- Pin all dependencies, preferably with a lock file or Docker image.
- Set a single source of truth for feature names and category values so notebook and API cannot silently diverge.
- Add a `GET /health` or `GET /model-info` endpoint returning model version and training metadata, never user data.

### B. Strengthen evaluation

Report MAE, RMSE, R², and a simple mean-prediction baseline. Use repeated K-fold cross-validation on the training data and keep one untouched final test set. Add residual plots, predicted-vs-actual plots, error distribution, and worst-case examples.

Evaluate by meaningful subgroups: academic level, gender, stress level, major country groups, and low/medium/high target ranges. Report subgroup MAE and sample size; do not make fairness claims from tiny groups.

### C. Compare stronger candidate models

Keep Linear Regression as an interpretable baseline and compare tuned Random Forest with Gradient Boosting/HistGradientBoosting, ExtraTrees, XGBoost or LightGBM if allowed by the project environment, and a regularized linear model such as Ridge/Elastic Net. Use the same cross-validation protocol and choose the model using a documented criterion, not only the highest R².

### D. Validate uncertainty properly

Add conformal prediction intervals using a calibration split or cross-conformal method. Measure interval coverage and average interval width. Return fields such as `prediction`, `interval_low`, `interval_high`, `interval_coverage_target`, and `model_version`. Avoid presenting tree spread as confidence.

## Priority 2 — Advanced ML features

### A. Explainable predictions

Add a backend endpoint that returns global feature importance and local explanations for an individual prediction. Prefer SHAP or permutation importance. Translate explanations carefully: “This pattern was associated with a lower predicted score in the training data,” not “this caused your score.” Show the top positive and negative contributors with a plain-language disclaimer.

### B. Scenario simulator with guardrails

Keep the existing what-if simulator, but make it more rigorous:

- Send one scenario request containing all changed features instead of making many uncontrolled calls.
- Show the predicted change plus the uncertainty interval.
- Label it as a model-based scenario, not a guaranteed outcome.
- Prevent unrealistic combinations and show a warning when the scenario is outside the training-data range.
- Add a counterfactual explanation such as “within the model, the smallest change among tested habits that raises the prediction by about 0.5 points is …” only if supported by a proper search and constraints.

### C. Drift and data quality monitoring

Create a validation module with schema checks, valid ranges, category checks, duplicate checks, missingness checks, and distribution checks. Add a small monitoring dashboard for input drift, prediction drift, error drift when labels become available, API latency, and rate-limit events. Evidently, whylogs, or a lightweight custom implementation can work.

### D. Model card and data card

Add documentation covering intended use, non-intended use, population, data source, limitations, target definition, known biases, subgroup performance, uncertainty, privacy, and emergency-support boundaries. This will make the project look much more professional than adding another visual widget.

## Priority 3 — Production engineering

- Add `pytest` tests for preprocessing, validation, prediction schema, country grouping, benchmark behavior, and rate limiting.
- Add API contract tests and frontend smoke tests.
- Add Docker and `docker-compose` for the API and frontend.
- Add GitHub Actions for linting, tests, notebook execution, and model-artifact checks.
- Use structured logging and request IDs; never log raw mental-health inputs.
- Add a clear privacy policy, retention statement, and consent notice before collecting any optional journal or mood data.
- Move support numbers to a verified, versioned source or an administrator-maintained configuration. Hardcoded helplines can become outdated.
- Add accessibility checks: keyboard navigation, visible focus states, proper tab semantics, reduced-motion support, and screen-reader labels.

## Recommended advanced feature set for the final demo

1. **Prediction:** score plus calibrated prediction interval.
2. **Explanation:** top three model-associated drivers for this prediction.
3. **Benchmark:** comparison with a versioned reference population, including sample size.
4. **What-if analysis:** constrained scenario simulation with uncertainty.
5. **Wellness plan:** recommendations clearly separated from model output and clinical care.
6. **Model transparency page:** model card, dataset summary, limitations, and subgroup metrics.
7. **Monitoring page:** data drift, prediction drift, latency, and model version.
8. **Reproducible pipeline:** one command to validate data, train, evaluate, save, and export the model bundle.

## Suggested implementation order

### Milestone 1: Fix and verify

Correct the saved estimator, remove duplicates, handle invalid physical-activity values in a reusable preprocessing function, pin dependencies, and add tests.

### Milestone 2: Trustworthy evaluation

Add repeated cross-validation, a locked test set, baseline comparison, subgroup metrics, residual analysis, and a model card.

### Milestone 3: Advanced prediction experience

Add calibrated conformal intervals, SHAP/permutation explanations, backend-computed percentiles, and scenario-range warnings.

### Milestone 4: Production readiness

Add Docker, CI/CD, monitoring, drift checks, structured privacy-safe logging, and a model registry/versioning approach.

## Minimum code fix for the current notebook

Replace the final save cell with the tuned estimator and save metadata alongside it:

```python
import joblib
from datetime import datetime, timezone

model_bundle = {
    "model": random_search.best_estimator_,
    "model_name": "random_forest_tuned",
    "trained_at": datetime.now(timezone.utc).isoformat(),
    "features": feature_col,
    "best_params": random_search.best_params_,
    "test_metrics": {
        "r2": float(rf_tuned_r2),
        "mae": float(rf_tuned_mae),
        "rmse": float(rf_tuned_rmse),
    },
}
joblib.dump(model_bundle, "Mental_Health_Model.pkl")
```

The API must then load `bundle["model"]` rather than assuming the pickle itself is a Pipeline. This change should be made together with a model version and a test that loads the artifact and runs one prediction.
