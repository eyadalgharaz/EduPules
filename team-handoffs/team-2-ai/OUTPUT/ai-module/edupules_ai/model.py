"""
Risk scoring interface + an explainable linear (logistic) scorer.

No trained model ships in this package. LinearRiskModel needs coefficients
from a trained, evaluated artifact registered in ai.model_versions (see
model-evaluation-report-template.md). Without an active model the API answers
503 ai.model_unavailable — it never invents a score.
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Optional, Protocol

RISK_LEVELS = ("Normal", "Low", "High", "Critical")


class NoActiveModel(RuntimeError):
    code = "ai.model_unavailable"


class RiskModel(Protocol):
    version: str
    explanation_method: str

    def predict(self, features: dict) -> dict:
        """features = derive_features(...) output → risk-prediction-output fields (minus ids/timestamps)."""


@dataclass(frozen=True)
class LinearRiskModel:
    """
    p = sigmoid(intercept + Σ coef_i · (x_i − mean_i) / scale_i); exact per-feature
    contributions in logit units (explanation_method = linear_exact).
    Missing features contribute 0 and are reported in data_quality.missing_features.
    thresholds: ascending cut-points for Low, High, Critical, e.g. {"Low":0.25,"High":0.5,"Critical":0.75}
    """
    version: str
    intercept: float
    coefficients: dict
    means: dict
    scales: dict
    thresholds: dict
    explanation_method: str = "linear_exact"

    def level(self, p: float) -> str:
        lvl = "Normal"
        for name in ("Low", "High", "Critical"):
            if p >= self.thresholds[name]:
                lvl = name
        return lvl

    def predict(self, features: dict) -> dict:
        vals = features["values"]
        contribs = []
        z = self.intercept
        for name, coef in self.coefficients.items():
            v = vals.get(name)
            if v is None:
                continue
            x = (float(v) - self.means.get(name, 0.0)) / (self.scales.get(name) or 1.0)
            c = coef * x
            z += c
            contribs.append({"feature": name, "value": v, "contribution": round(c, 6),
                             "direction": "increases_risk" if c > 0 else "decreases_risk"})
        p = 1 / (1 + math.exp(-z))
        contribs.sort(key=lambda f: abs(f["contribution"]), reverse=True)
        missing = [m for m in features["missing"] if m in self.coefficients]
        return {"model_version": self.version, "risk_score": round(p, 5), "risk_level": self.level(p),
                "explanation_method": self.explanation_method, "factors": contribs,
                "confidence": None, "data_as_of": features["as_of"],
                "data_quality": {"missing_features": missing, "is_low_data": features["is_low_data"]}}


class ModelRegistry:
    """Holds the active model per task (loaded from ai.model_versions / artifact store at startup)."""

    def __init__(self) -> None:
        self._active: dict[str, RiskModel] = {}

    def activate(self, task: str, model: RiskModel) -> None:
        self._active[task] = model

    def active(self, task: str = "risk") -> RiskModel:
        m = self._active.get(task)
        if m is None:
            raise NoActiveModel(f"no active model for task {task!r}")
        return m

    def has_active(self, task: str = "risk") -> bool:
        return task in self._active
