# Model Card — Student Mental Wellness Score

## Intended use

This model estimates an observational wellness score from student lifestyle, social-media, and self-reported stress patterns. It is intended for an educational portfolio demonstration and personal reflection.

## Non-intended use

It must not be used for diagnosis, medical triage, clinical decisions, admissions, employment, insurance, disciplinary decisions, or emergency-risk assessment. It does not diagnose depression, anxiety, self-harm risk, or any other condition.

## Data and target

The project uses the included student social-media and mental-health dataset. The target is `Mental_Health_Score`, a numeric score between approximately 3.6 and 9.4 in the supplied data. The target is observational and may reflect self-reporting, sampling choices, or synthetic data-generation patterns.

## Model

The upgraded training pipeline validates ranges, removes duplicate rows, clips invalid negative activity values, groups rare countries, tunes a Random Forest regressor with cross-validation, and saves a versioned bundle containing the model, metadata, feature schema, data hash, and test metrics.

## Interpretation

Feature explanations are model associations produced by one-at-a-time reference-profile perturbation. They do not establish causation. A what-if scenario is not a guarantee that a real person's score will change.

## Limitations and risks

- The dataset may not represent students outside the source population.
- Some countries and categories have very small sample sizes.
- The model can reproduce biases or artifacts in the data.
- A single score simplifies a complex human experience.
- Prediction intervals must be validated before being described as confidence intervals.
- Helpline information must be verified and maintained before production use.

## Safety

The application should direct people who feel unsafe or in crisis to local emergency services, a trusted person, a qualified professional, or a verified crisis-support directory. This application is not a substitute for professional care.
