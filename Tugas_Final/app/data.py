"""Data pasar, statistik, dan prediksi. Semua keluaran berupa JSON polos untuk UI."""
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import streamlit as st
import yfinance as yf
from scipy.stats import gaussian_kde

BASE_DIR = Path(__file__).resolve().parent
TIME_STEPS = 21
PERCENTILES = [10, 25, 50, 75, 95]


def _list(values, digits=6):
    return [None if pd.isna(v) else round(float(v), digits) for v in values]


def _dates(index):
    return index.strftime("%Y-%m-%d").tolist()


def _curve(kde, lo, hi, n):
    x = np.linspace(lo, hi, n)
    return {"x": _list(x), "y": _list(kde(x), 4)}


@st.cache_data(ttl=3600, show_spinner=False)
def load_prices():
    ptro = yf.download("PTRO.JK", start="2015-01-01", auto_adjust=True, progress=False)
    if ptro is None or ptro.empty:
        # Exception tidak ikut ter-cache, jadi "Coba lagi" benar-benar mengunduh ulang.
        raise RuntimeError("Yahoo Finance tidak mengembalikan data PTRO.JK")
    if isinstance(ptro.columns, pd.MultiIndex):
        ptro.columns = ptro.columns.get_level_values(0)
    ptro.index = pd.to_datetime(ptro.index)
    return ptro.dropna(subset=["Close"])


def features(ptro):
    """Log return dan volatilitas 21 hari, sama dengan notebook pelatihan."""
    log_return = np.log(ptro["Close"] / ptro["Close"].shift(1))
    return pd.DataFrame({
        "X_lr": log_return,
        "X_stdt": log_return.rolling(TIME_STEPS).std(),
    }).dropna()


def market_payload(ptro):
    # Halaman Data Saham mengabaikan hari tanpa transaksi; model memakai semua hari.
    traded = ptro[ptro["Volume"] > 0]
    lr = np.log(traded["Close"] / traded["Close"].shift(1))
    ret = lr.dropna()
    density, edges = np.histogram(ret, bins=50, density=True)

    vol = features(ptro)["X_stdt"]
    kde = gaussian_kde(vol, bw_method=0.5)
    levels = np.percentile(vol, PERCENTILES)

    return {
        "prices": {
            "dates": _dates(traded.index),
            **{c.lower(): _list(traded[c], 2) for c in ("Open", "High", "Low", "Close", "Volume")},
            "ma21": _list(traded["Close"].rolling(TIME_STEPS).mean(), 2),
            "logReturn": _list(lr),
            "std21": _list(lr.rolling(TIME_STEPS).std()),
        },
        "returns": {
            "edges": _list(edges),
            "density": _list(density, 4),
            "kde": _curve(gaussian_kde(ret), ret.min(), ret.max(), 200),
        },
        "volatility": {
            "dates": _dates(vol.index),
            "values": _list(vol),
            "kde": _curve(kde, vol.min(), vol.max(), 240),
            "percentiles": [
                {"p": p, "value": float(v), "density": float(kde(v)[0])}
                for p, v in zip(PERCENTILES, levels)
            ],
        },
    }


@st.cache_resource(show_spinner=False)
def load_artifacts():
    from tensorflow.keras.models import load_model  # impor berat, tunda sampai dibutuhkan

    return (
        load_model(BASE_DIR / "PTRO_LSTM_Volatility.h5", compile=False),
        joblib.load(BASE_DIR / "PTRO_scaler_X.pkl"),
        joblib.load(BASE_DIR / "PTRO_scaler_Y.pkl"),
    )


def forecast_payload(ptro):
    data = features(ptro)
    model, scaler_X, scaler_Y = load_artifacts()
    window = scaler_X.transform(data[["X_lr", "X_stdt"]])[-TIME_STEPS:]
    scaled = model.predict(window.reshape(1, TIME_STEPS, 2), verbose=0)
    predicted = float(scaler_Y.inverse_transform(scaled)[0][0])
    latest = float(data["X_stdt"].iloc[-1])

    p25, p75, p95 = np.percentile(data["X_stdt"], [25, 75, 95])
    risk = ("low" if predicted < p25 else "medium" if predicted < p75
            else "high" if predicted < p95 else "extreme")
    return {
        "date": data.index[-1].strftime("%Y-%m-%d"),
        "latest": latest,
        "predicted": predicted,
        "changePct": (predicted - latest) / latest * 100,
        "risk": risk,
    }
