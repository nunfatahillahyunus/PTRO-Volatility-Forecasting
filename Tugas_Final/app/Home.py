"""PTRO Volatility Forecasting: Streamlit menyiapkan data, UI Astryx ada di frontend/."""
import logging

import streamlit as st
import streamlit.components.v1 as components

import market as backend

st.set_page_config(page_title="PTRO Volatility Forecasting", layout="wide")

# UI mengisi seluruh jendela, jadi kerangka bawaan Streamlit disembunyikan.
st.markdown(
    """
    <style>
    header[data-testid="stHeader"], [data-testid="stStatusWidget"], [data-testid="stSidebar"] { display: none; }
    iframe[data-testid="stCustomComponentV1"], iframe[title="Home.ptro_ui"] {
        position: fixed; inset: 0; width: 100vw; height: 100dvh !important; border: 0; z-index: 1000;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

ptro_ui = components.declare_component("ptro_ui", path=str(backend.BASE_DIR / "frontend" / "dist"))

# Navigasi terjadi di UI; halaman didaftarkan agar URL lama tetap bisa dibuka langsung.
def _page():
    pass


st.navigation(
    [st.Page(_page, title="PTRO Volatility Forecasting", url_path="home", default=True)]
    + [
        st.Page(lambda: None, title=f"{title} | PTRO", url_path=path)
        for path, title in {
            "Stock_Data": "Data Saham",
            "EDA": "EDA",
            "LSTM": "Model LSTM",
            "Forecasting": "Prakiraan",
        }.items()
    ],
    position="hidden",
).run()

state = st.session_state
market, forecast, error = state.get("market"), state.get("forecast"), state.get("error")

event = ptro_ui(market=market, forecast=forecast, error=error, key="ptro", default=None)

if event and event.get("retry") != state.get("retry"):
    state.retry = event["retry"]
    state.error = None
    st.rerun()

# UI sudah tampil di atas; muat data bertahap, lalu kirim ulang.
if error is None and (market is None or forecast is None):
    step = "market" if market is None else "forecast"
    try:
        prices = backend.load_prices()
        state[step] = backend.market_payload(prices) if step == "market" else backend.forecast_payload(prices)
    except Exception:
        logging.exception("Gagal memuat %s", step)
        state.error = step
    st.rerun()
