# PTRO Volatility Forecasting using LSTM

Web application for analyzing and forecasting the volatility of **PT Petrosea Tbk (PTRO)** stock using **Long Short-Term Memory (LSTM)**.

Link: https://ptro-volatility-forecasting-gbggvoddyppifif4bcbl5k.streamlit.app/ 
## Overview

This project was developed to support stock risk analysis by modeling historical volatility patterns of PTRO.  
The application includes:

- Stock data exploration
- Return and volatility analysis
- Volatility distribution visualization
- LSTM modeling
- Model evaluation
- Volatility forecasting
- Risk classification

## Objectives

The main objective of this project is to build a machine learning model that can predict **next-day volatility** of PTRO stock based on historical market behavior.

## Why PTRO?

PTRO was selected because it is a mining-sector stock with relatively dynamic price movements and volatility characteristics that make it suitable for time series risk analysis.

## Dataset

Data is collected from **Yahoo Finance** using the ticker:

- `PTRO.JK`

Data period used in the project:

- **2015 to present**

Features used:

- `Close`
- `Log Return`
- `21-day Rolling Volatility`

Target variable:

- `Y` = volatility at **t+1**

## Methodology

The workflow in this project is:

1. Data collection from Yahoo Finance
2. Exploratory Data Analysis (EDA)
3. Feature engineering
4. Dataset splitting
5. Scaling
6. Sequence creation for LSTM
7. Model training
8. Evaluation
9. Forecasting
10. Risk classification

## Model Architecture

The model uses:

- **LSTM layer**
- **Dropout layer**
- **Dense output layer**

Main configuration:

- Window size: **21 days**
- Loss function: **MSE**
- Optimizer: **Adam**

## Evaluation Metrics

The model is evaluated using:

- **MAE**
- **RMSE**

Example results from the latest experiment:

- **MAE**: 0.0483
- **RMSE**: 0.0707

## Web Application Features

### 1. Home
- Project overview
- PTRO profile
- Analysis workflow
- Application navigation

### 2. Stock Data & EDA
- Historical stock table
- Closing price and moving average chart
- Log return visualization
- Volatility distribution
- Correlation matrix
- Dataset split information

### 3. LSTM Modeling
- Sequence configuration
- Model architecture
- Training vs validation loss
- Actual vs predicted volatility
- Evaluation metrics

### 4. Forecasting
- Latest volatility
- Predicted volatility for t+1
- Risk classification

## Risk Classification

Volatility risk is grouped based on distribution thresholds:

- **Low Risk**
- **Medium Risk**
- **High Risk**
- **Extreme Risk**

## Project Structure

```text
PTRO-Volatility-Forecasting/
├── .streamlit/config.toml
└── Tugas_Final/
    ├── TugasFinal - Copy.ipynb      # training notebook
    └── app/
        ├── Home.py                  # Streamlit entrypoint and URLs
        ├── data.py                  # Yahoo Finance data, statistics, LSTM forecast
        ├── build_report.py          # writes frontend/public/report.json
        ├── frontend/                # React UI built with Astryx
        │   ├── src/
        │   └── dist/                # built UI, committed so the deploy needs no Node.js
        ├── CSV/  Stat/
        ├── PTRO_LSTM_Volatility.h5
        ├── PTRO_scaler_X.pkl  PTRO_scaler_Y.pkl
        └── requirements.txt
```

## Running Locally

```bash
pip install -r Tugas_Final/app/requirements.txt
streamlit run Tugas_Final/app/Home.py
```

After changing anything in `frontend/src`, rebuild and commit `dist/`:

```bash
cd Tugas_Final/app/frontend
npm ci
npm run build
```
