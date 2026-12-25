# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Existing Streamlit app (Python) deployed on Streamlit Community Cloud. The owner asked for the UI to be built with Astryx (React, `@astryxdesign/core`). The Streamlit entrypoint `Tugas_Final/app/Home.py` must keep working.

## Users
Inferred, not confirmed: lecturers/reviewers of the final project (Tugas Final, Vinix7) and students or retail investors who want to read the risk of PTRO stock. Readers speak Indonesian and know English statistics terms.

## Product Purpose
Forecast next-day (t+1) 21-day rolling volatility of PT Petrosea Tbk (PTRO.JK) with an LSTM, place the forecast in a risk class derived from PTRO's own history, and show how the number was produced (data, EDA, model, evaluation).

## Positioning
The forecast is judged against PTRO's own volatility percentiles (P25, P75, P95), not a generic market scale.

## Constraints and facts
- Data: Yahoo Finance `PTRO.JK`, 2015 to present, fetched at runtime; it can fail or be slow.
- Inputs: log return and 21-day rolling standard deviation; window 21 days; target volatility t+1.
- Model: LSTM 128 units, dropout 0.2, dense 1; Adam, MAE, batch 32, max 100 epochs, early stopping patience 8. It predicts a correction to the standard deviation of the 20 returns already known for t+1.
- Risk classes: Low < P25, Medium P25-P75, High P75-P95, Extreme >= P95.
- MAE and RMSE are in Min-Max scaled units, not in volatility units.
- Existing logos: Petrosea (`logo.png`), Vinix7 (`VINIX7.png`). Credit: Kelompok 4.

## Accessibility
Inferred: WCAG 2.2 AA contrast, keyboard access, reduced motion; risk is never conveyed by color alone.
