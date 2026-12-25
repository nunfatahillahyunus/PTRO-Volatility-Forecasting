"""Masukan dan keluaran LSTM. Dipakai bersama oleh notebook, build_report.py, dan aplikasi."""
import numpy as np

TIME_STEPS = 21
MIN_VOL = 1e-3  # menghindari pembagian nol saat saham lama tidak bergerak


def make_windows(log_return, vol):
    """Satu jendela 21 hari untuk setiap hari t, mulai hari ke-21.

    Volatilitas t+1 dihitung dari 21 return, dan 20 di antaranya sudah diketahui pada hari t.
    `known` adalah simpangan baku 20 return itu; LSTM hanya memprediksi koreksinya.
    """
    windows = lambda a: np.lib.stride_tricks.sliding_window_view(np.asarray(a, float), TIME_STEPS)
    r, v = windows(log_return), windows(vol)
    known = np.maximum(r[:, 1:].std(axis=1, ddof=1), MIN_VOL)
    k = known[:, None]
    return np.stack([r / k, np.abs(r) / k, v / k], axis=2), known


def to_volatility(output, known):
    """Keluaran LSTM adalah log(volatilitas t+1 / known)."""
    return known * np.exp(np.asarray(output).reshape(-1))
