"""Bangun frontend/public/report.json dari artefak model yang sudah ada.

Jalankan ulang hanya bila model atau CSV berubah:
    python build_report.py && cd frontend && npm run build
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import yfinance as yf

from market import load_lstm
from volatility import TIME_STEPS, make_windows, to_volatility

BASE = Path(__file__).resolve().parent
COLS = ["X_lr", "X_stdt", "Y"]

frames = {k: pd.read_csv(BASE / f"CSV/data_{k}_scaled.csv") for k in ("train", "val", "test")}
scaled = pd.concat(frames.values(), ignore_index=True)

# CSV tidak menyimpan tanggal: hitung ulang log return, lalu cocokkan nilainya.
# Yahoo belakangan menghapus dua baris libur bursa yang masih ada saat CSV dibuat.
REMOVED_BY_YAHOO = pd.to_datetime(["2026-05-14", "2026-05-15"])
px = yf.download("PTRO.JK", start="2015-01-01", end="2026-05-28", auto_adjust=True, progress=False)
close = px["Close"].iloc[:, 0]
close = close.reindex(close.index.union(REMOVED_BY_YAHOO)).ffill()
lr = np.log(close / close.shift(1)).iloc[TIME_STEPS:TIME_STEPS + len(scaled)]
scaler_X, scaler_Y = (joblib.load(BASE / f"PTRO_scaler_{v}.pkl") for v in "XY")
gap = np.abs(lr.values * scaler_X.scale_[0] + scaler_X.min_[0] - scaled["X_lr"].values).max()
assert gap < 0.001, f"tanggal tidak cocok dengan CSV (selisih {gap:.4f})"
dates = lr.index.strftime("%Y-%m-%d").tolist()

test = frames["test"]
seq, known = make_windows(*scaler_X.inverse_transform(test[["X_lr", "X_stdt"]]).T)
actual = test["Y"].values[TIME_STEPS - 1:]  # Y sudah berisi volatilitas t+1
pred = to_volatility(load_lstm().predict(seq, verbose=0), known) * scaler_Y.scale_[0] + scaler_Y.min_[0]

# Pembanding tanpa LSTM; konstanta adalah median rasio data latih.
def split_values(name):
    x = scaler_X.inverse_transform(frames[name][["X_lr", "X_stdt"]])
    return make_windows(x[:, 0], x[:, 1])[1], scaler_Y.inverse_transform(frames[name][["Y"]])[TIME_STEPS - 1:, 0]


train_known, train_next = split_values("train")
to_scaled = lambda v: v * scaler_Y.scale_[0] + scaler_Y.min_[0]
guesses = {
    "lstm": pred,
    "constant": to_scaled(known * np.median(train_next / train_known)),
    "known": to_scaled(known),
    "today": test["X_stdt"].values[TIME_STEPS - 1:],
}

history = json.loads((BASE / "training_history.json").read_text())
loss = [list(pair) for pair in zip(history["loss"], history["val_loss"])]

r4 = lambda a: [round(float(v), 4) for v in a]
report = {
    "dates": dates,
    "series": {c: r4(scaled[c]) for c in COLS},
    # Rentang asli X_stdt, untuk mengembalikan volatilitas ke satuan aslinya.
    "volRange": [float(scaler_X.data_min_[1]), float(scaler_X.data_max_[1])],
    "rows": {k: len(f) for k, f in frames.items()},
    "sequences": {k: len(f) - TIME_STEPS + 1 for k, f in frames.items()},
    "stats": {k: {c: r4([f[c].mean(), f[c].std(), f[c].median()]) for c in COLS} for k, f in frames.items()},
    "test": {"dates": dates[-len(actual):], "actual": r4(actual), "pred": r4(pred)},
    "loss": loss,
    "compare": {k: {"mae": round(float(np.abs(g - actual).mean()), 4),
                    "rmse": round(float(np.sqrt(((g - actual) ** 2).mean())), 4)} for k, g in guesses.items()},
    "mae": round(float(np.abs(pred - actual).mean()), 4),
    "rmse": round(float(np.sqrt(((pred - actual) ** 2).mean())), 4),
}
out = BASE / "frontend/public/report.json"
out.write_text(json.dumps(report, separators=(",", ":")), encoding="utf-8")
print(out, out.stat().st_size, "gap", gap, "MAE", report["mae"], "RMSE", report["rmse"], dates[0], dates[-1])
