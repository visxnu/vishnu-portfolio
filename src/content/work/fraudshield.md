---
title: "FraudShield: catching UPI fraud in about a millisecond"
project: fraudshield
description: "A real-time fraud model that catches 97.2% of fraud at a 0.1% false-alarm rate, with drift monitoring, shadow testing and SHAP reason codes."
role: "Solo project · data simulation, modelling, serving, monitoring"
pipeline:
  - step: "Payment event"
    detail: "540K simulated UPI payments, 4 fraud scenarios"
  - step: "Feature pipeline"
    detail: "37 point-in-time features, shared by training and serving"
  - step: "XGBoost model"
    detail: "Tracked and versioned in MLflow"
  - step: "Scoring API"
    detail: "FastAPI, ~1 ms per decision, SHAP reason codes"
  - step: "Monitoring"
    detail: "PSI drift, delayed labels, shadow testing"
results:
  - value: "97.2%"
    label: "of fraud caught at a 0.1% false-alarm rate"
  - value: "34.2%"
    label: "caught by the rules baseline at the same rate"
  - value: "24%"
    label: "lower fraud-plus-review cost after a monitored retrain"
---

## The problem

Fraud models fail quietly. They look excellent offline, then leak data between training and serving, or decay when fraudsters change tactics. I wanted a system that is honest about its numbers and keeps them honest after launch.

## What I built

I simulated 540K UPI payments with four fraud scenarios and realistic look-alikes, then built a streaming feature pipeline of 37 point-in-time features used by both training and serving. Tests prove there is no data leakage and no train/serve skew.

The model is XGBoost, trained on a time-based split. A FastAPI service scores each payment in about a millisecond and returns SHAP reason codes, so an analyst can see why a payment was flagged. Models are tracked and versioned in MLflow, and an analyst dashboard is deployed on Render.

## Being honest about the numbers

My first dataset was too easy: the model scored a PR-AUC of 0.99, which is a warning sign, not a win. I made the data more realistic before trusting any result. Thresholds are chosen by business cost, not by a default of 0.5.

On the final data the model catches 97.2% of fraud at a 0.1% false-alarm rate. A rules baseline catches 34.2% at the same rate.

## After launch

Monitoring tracks drift with the population stability index and handles labels that arrive late. When the simulated fraudsters changed tactics, shadow testing compared a retrained model against the live one, and promoting it cut fraud-plus-review cost by 24%.

The project runs 55 automated tests in GitHub Actions.
