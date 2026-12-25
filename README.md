# PTRO Volatility Forecasting

[![Live demo](https://img.shields.io/badge/demo-Streamlit-FF4B4B?logo=streamlit&logoColor=white)](https://ptro-volatility-forecasting-gbggvoddyppifif4bcbl5k.streamlit.app/)
![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-3776AB?logo=python&logoColor=white)
![Keras 3](https://img.shields.io/badge/keras-3-D00000?logo=keras&logoColor=white)
![React 19](https://img.shields.io/badge/react-19-20232A?logo=react)

A web application that forecasts the volatility of **PT Petrosea Tbk (IDX: PTRO)** stock with a Long Short-Term Memory (LSTM) network and translates the forecast into a risk class.

**[Open the live app](https://ptro-volatility-forecasting-gbggvoddyppifif4bcbl5k.streamlit.app/)** (the interface is in Indonesian)

![Landing page with the latest forecast and monthly volatility since 2015](docs/landing.webp)

## Contents

- [Overview](#overview)
- [Features](#features)
- [Methodology](#methodology)
- [Results](#results)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Limitations](#limitations)
- [Credits](#credits)

## Overview

PTRO is a mining-sector stock with volatile price movements, which makes it a useful case for time series risk analysis. The app downloads the latest prices from Yahoo Finance, computes 21-day rolling volatility, and runs a trained LSTM to estimate the next value. The estimate is then compared with PTRO's own history since 2015, so readers see a risk level as well as a number.

## Features

| Page | What it shows |
|---|---|
| **Ringkasan** (Overview) | Latest forecast, monthly volatility since 2015, current price, risk class guide, model accuracy, project background |
| **Prakiraan** (Forecast) | Next volatility estimate, risk class, and recent history |
| **Data saham** (Stock data) | Historical prices, 21-day moving average, volume, returns |
| **EDA** | Return and volatility analysis, distributions, correlation, dataset split |
| **Model LSTM** | Architecture, training and validation loss, actual vs. predicted values, metrics |

![Forecast page with risk bands](docs/forecast.webp)

## Methodology

1. **Collect** daily `PTRO.JK` prices from Yahoo Finance, from 2015 onward.
2. **Engineer features**: log return and 21-day rolling standard deviation of log returns.
3. **Split** chronologically into 2,225 training, 278 validation, and 279 test rows.
4. **Scale** with a min-max scaler fitted on the training data only.
5. **Train** an LSTM on sequences of 21 trading days.
6. **Evaluate** on the test set, then **forecast** from the latest 21 trading days.

### Model

| Setting | Value |
|---|---|
| Input | 21 days × 2 features (log return, volatility) |
| Layers | LSTM (128 units), Dropout (0.2), Dense (1) |
| Loss and optimizer | MSE, Adam |
| Training | Batch size 32, up to 100 epochs, early stopping with patience 5 |

### Risk classes

Thresholds are percentiles of PTRO's own volatility since 2015 and are recalculated from the latest data.

| Class | Predicted volatility |
|---|---|
| Low | Below P25 |
| Medium | P25 to P75 |
| High | P75 to P95 |
| Extreme | P95 or above |

## Results

Test-set errors on the scaled target. The naive baseline assumes volatility stays at its last known value.

| Model | MAE | RMSE |
|---|---|---|
| LSTM | 0.0483 | **0.0707** |
| Naive baseline | **0.0443** | 0.0720 |

The LSTM has a slightly lower RMSE, while the baseline has a lower MAE.

## Getting started

Requires Python 3.11 or later and an internet connection for Yahoo Finance.

```bash
git clone https://github.com/nunfatahillahyunus/PTRO-Volatility-Forecasting.git
cd PTRO-Volatility-Forecasting
pip install -r Tugas_Final/app/requirements.txt
streamlit run Tugas_Final/app/Home.py
```

The app opens at `http://localhost:8501`.

### Changing the interface

The built interface is committed, so running the app does not need Node.js. To change it, install Node.js 22.12 or later, edit `frontend/src`, then rebuild and commit `dist/`:

```bash
cd Tugas_Final/app/frontend
npm ci
npm run build
```

If the model or the CSV files change, regenerate the figures for the EDA and model pages with `python build_report.py` in `Tugas_Final/app` before building.

## Project structure

```text
PTRO-Volatility-Forecasting/
├── Tugas_Final/
│   ├── TugasFinal - Copy.ipynb    # Analysis and training notebook
│   └── app/
│       ├── Home.py                # Streamlit entry point
│       ├── data.py                # Market data, statistics, and forecast
│       ├── build_report.py        # Generates data for the EDA and model pages
│       ├── PTRO_LSTM_Volatility.h5
│       ├── PTRO_scaler_X.pkl, PTRO_scaler_Y.pkl
│       ├── CSV/                   # Scaled training, validation, and test sets
│       ├── Stat/                  # Charts exported from the notebook
│       ├── requirements.txt
│       └── frontend/              # React interface built with Astryx
│           ├── src/
│           └── dist/              # Production build served by Streamlit
├── docs/                          # README screenshots
├── DESIGN.md                      # Interface design guide
└── PRODUCT.md                     # Product context
```

**Built with** TensorFlow/Keras, scikit-learn, pandas, Streamlit, React, TypeScript, Astryx, and D3.

## Limitations

- **Forecast horizon:** the target column is already shifted one day ahead, and sequence creation shifts it once more. The trained model therefore appears to target t+2, although the app labels the forecast t+1. Fixing this requires retraining.
- **Inputs:** the model uses price history only. It does not see news, fundamentals, or market-wide factors.
- **Data availability:** live figures depend on Yahoo Finance, which may delay or revise its data.

This project is for education and research. It is not investment advice.

## Credits

Final project (*Tugas Final*) by Kelompok 4, Vinix7.

Market data comes from Yahoo Finance. The Petrosea name, logo, and photographs belong to PT Petrosea Tbk. This project is not affiliated with or endorsed by the company.
