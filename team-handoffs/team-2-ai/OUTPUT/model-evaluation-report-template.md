# Model Evaluation Report — `<model version>`

> Required before `POST /api/v1/ai/models/{version}/promote`. Attach to the
> `ai.model_versions` row (`evaluation_report_url`). Values must come from a
> reproducible run (commit SHA + data snapshot id). **No placeholder numbers.**

## 1. Identification

| Field | Value |
|---|---|
| Model version | |
| Task | risk / dropout / course_failure / gpa_forecast |
| Algorithm & library versions | |
| Feature set version | |
| Code commit | |
| Training data snapshot | (as_of range, #students, #terms) |
| Author / reviewer | |
| Date | |

## 2. Target definition

* Adverse outcome being predicted (e.g. "fails ≥1 course or GPA < 2.0 at end of term"):
* Prediction horizon & decision point (e.g. week 6 of term):
* Label source (Team 1 published grades of term T):
* Class balance (positives / total):

## 3. Data

* Inclusion/exclusion criteria:
* Train / validation / test split (must be **temporal**: train on earlier terms, test on later):
* Missing-data handling (no imputation with invented constants without a flag feature):
* Leakage review (features computed strictly from data available before the decision point): ☐ done

## 4. Performance (test set)

| Metric | Value | Acceptance threshold | Pass |
|---|---|---|---|
| ROC-AUC | | ≥ 0.75 | |
| PR-AUC | | ≥ 2× prevalence | |
| Brier score | | ≤ baseline (prevalence) − 10 % | |
| Expected calibration error | | ≤ 0.05 | |
| Recall at top-10 % risk | | report | |
| Precision at alert threshold | | report | |

Baseline comparison: current `risk-baseline-rule-2.0.0` (the legacy rule-based scorer) on the same test set.

## 5. Threshold → risk level mapping

| Level | Score range | % of students (test) | Observed adverse rate |
|---|---|---|---|
| Normal | | | |
| Low | | | |
| High | | | |
| Critical | | | |

## 6. Fairness & subgroup analysis

Report metrics per subgroup available to the institution (program, level, gender if collected lawfully, scholarship status). Flag any subgroup with ROC-AUC lower by > 0.05 or false-negative rate higher by > 10 pp.

| Subgroup | n | ROC-AUC | FNR at alert threshold | Notes |
|---|---|---|---|---|

## 7. Explainability

* Method (`shap_tree` / `linear_exact` / …) and validation that factor contributions sum to the model output:
* Top global features:
* Sample of 5 student-level explanations reviewed by an academic advisor: ☐

## 8. Robustness & monitoring plan

* Drift metrics monitored in production (PSI per feature, score distribution):
* Retraining trigger:
* Fallback if the model is unavailable: return `503` and keep last assessment with its `assessed_at` (never invent scores).

## 9. Risks, limitations, and intended use

* Intended use: support advisors' prioritisation — **not** automated decisions about students.
* Known limitations:
* Human-in-the-loop requirements:

## 10. Sign-off

| Role | Name | Decision | Date |
|---|---|---|---|
| Team 2 lead | | | |
| Academic stakeholder | | | |
| Data protection officer | | | |
