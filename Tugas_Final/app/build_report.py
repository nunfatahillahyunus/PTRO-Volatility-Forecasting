"""Bangun frontend/public/report.json dari artefak model yang sudah ada.

Jalankan ulang hanya bila model, CSV, atau notebook berubah:
    python build_report.py && cd frontend && npm run build
"""
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd
import yfinance as yf

from data import TIME_STEPS, load_artifacts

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
model, scaler_X, _ = load_artifacts()
gap = np.abs(lr.values * scaler_X.scale_[0] + scaler_X.min_[0] - scaled["X_lr"].values).max()
assert gap < 0.001, f"tanggal tidak cocok dengan CSV (selisih {gap:.4f})"
dates = lr.index.strftime("%Y-%m-%d").tolist()

test = frames["test"]
seq = np.array([test[["X_lr", "X_stdt"]].values[i:i + TIME_STEPS] for i in range(len(test) - TIME_STEPS)])
actual = test["Y"].values[TIME_STEPS:]
pred = model.predict(seq, verbose=0)[:, 0]

nb = json.loads((BASE.parent / "TugasFinal - Copy.ipynb").read_text(encoding="utf-8"))
log = next("".join("".join(o.get("text", [])) for o in c["outputs"])
           for c in nb["cells"] if "history = model.fit" in "".join(c["source"]))
loss = [[float(a), float(b)] for a, b in re.findall(r"- loss: ([\d.]+) - val_loss: ([\d.]+)", log)]

r4 = lambda a: [round(float(v), 4) for v in a]
report = {
    "dates": dates,
    "series": {c: r4(scaled[c]) for c in COLS},
    # Rentang asli X_stdt, untuk mengembalikan volatilitas ke satuan aslinya.
    "volRange": [float(scaler_X.data_min_[1]), float(scaler_X.data_max_[1])],
    "rows": {k: len(f) for k, f in frames.items()},
    "sequences": {k: len(f) - TIME_STEPS for k, f in frames.items()},
    "stats": {k: {c: r4([f[c].mean(), f[c].std(), f[c].median()]) for c in COLS} for k, f in frames.items()},
    "test": {"dates": dates[-len(actual):], "actual": r4(actual), "pred": r4(pred)},
    "loss": loss,
    "mae": round(float(np.abs(pred - actual).mean()), 4),
    "rmse": round(float(np.sqrt(((pred - actual) ** 2).mean())), 4),
}
out = BASE / "frontend/public/report.json"
out.write_text(json.dumps(report, separators=(",", ":")), encoding="utf-8")
print(out, out.stat().st_size, "gap", gap, "MAE", report["mae"], "RMSE", report["rmse"], dates[0], dates[-1])
