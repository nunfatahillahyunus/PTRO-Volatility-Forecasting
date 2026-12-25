import { useEffect, useState } from 'react';

/** Bentuk data yang dikirim market.py. */
export type Risk = 'low' | 'medium' | 'high' | 'extreme';
export type Curve = { x: number[]; y: number[] };
export type Percentile = { p: number; value: number; density: number };
export type Market = {
  prices: {
    dates: string[];
    open: number[];
    high: number[];
    low: number[];
    close: number[];
    volume: number[];
    ma21: (number | null)[];
    logReturn: (number | null)[];
    std21: (number | null)[];
  };
  returns: { edges: number[]; density: number[]; kde: Curve };
  volatility: { dates: string[]; values: number[]; kde: Curve; percentiles: Percentile[] };
};
export type Forecast = {
  date: string;
  latest: number;
  predicted: number;
  changePct: number;
  risk: Risk;
  /** Simpangan baku 20 return yang masih dipakai besok. */
  known: number;
  /** 21 return terakhir; belum ada selama server masih menjalankan versi lama. */
  returns?: { dates: string[]; values: number[] };
};
export type Live = { market: Market | null; forecast: Forecast | null; error: 'market' | 'forecast' | null };

/** Bentuk public/report.json yang dibuat build_report.py. */
type Var = 'X_lr' | 'X_stdt' | 'Y';
type Split = 'train' | 'val' | 'test';
export type Report = {
  dates: string[];
  series: Record<Var, number[]>;
  volRange: [number, number];
  rows: Record<Split, number>;
  sequences: Record<Split, number>;
  stats: Record<Split, Record<Var, [number, number, number]>>;
  test: { dates: string[]; actual: number[]; pred: number[] };
  loss: [number, number][];
  /** MAE dan RMSE tiap cara menebak pada data uji. */
  compare: Record<'lstm' | 'constant' | 'known' | 'today', { mae: number; rmse: number }>;
  mae: number;
  rmse: number;
};

const send = (type: string, body: object = {}) =>
  window.parent.postMessage({ isStreamlitMessage: true, type: `streamlit:${type}`, ...body }, '*');

export const retry = () =>
  send('setComponentValue', { value: { retry: Date.now() }, dataType: 'json' });

export function useLive(): Live {
  const [live, setLive] = useState<Live>({ market: null, forecast: null, error: null });
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent || e.data?.type !== 'streamlit:render') return;
      restoreUrl();
      const { market, forecast, error } = e.data.args;
      setLive({ market: market ?? null, forecast: forecast ?? null, error: error ?? null });
    };
    window.addEventListener('message', onMessage);
    send('componentReady', { apiVersion: 1 });
    send('setFrameHeight', { height: window.innerHeight || 900 });
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return live;
}

let cached: Promise<Report> | undefined;
export function useReport() {
  const [report, setReport] = useState<Report | null>(null);
  useEffect(() => {
    cached ??= fetch('./report.json').then((r) => r.json());
    cached.then(setReport);
  }, []);
  return report;
}

/* Alamat halaman mengikuti URL Streamlit di jendela induk (asal yang sama). */
export const PAGES = ['', 'Stock_Data', 'EDA', 'LSTM', 'Forecasting'] as const;
export type Page = (typeof PAGES)[number];

const base = window.location.pathname.split('/component/')[0].replace(/\/$/, '');
export const hrefFor = (page: Page) => `${base}/${page}`;

function readPage(): Page {
  try {
    const last = window.parent.location.pathname.split('/').pop() ?? '';
    return PAGES.find((p) => p === last) ?? '';
  } catch {
    return '';
  }
}

let current = readPage();

/** Streamlit menulis ulang URL setiap skripnya berjalan; kembalikan ke halaman yang sedang dibuka. */
function restoreUrl() {
  try {
    if (readPage() !== current)
      window.parent.history.replaceState(window.parent.history.state, '', hrefFor(current) + window.parent.location.search);
  } catch {
    // Jendela induk beda asal: navigasi tetap jalan tanpa mengubah URL.
  }
}

export function usePage(): [Page, (page: Page) => void] {
  const [page, setPage] = useState<Page>(current);
  useEffect(() => {
    const sync = () => {
      const next = readPage();
      // Bila skrip Streamlit berjalan saat pengguna pindah halaman, riwayat berisi entri ganda; lewati.
      if (next === current) window.parent.history.back();
      else setPage((current = next));
    };
    try {
      window.parent.addEventListener('popstate', sync);
      return () => window.parent.removeEventListener('popstate', sync);
    } catch {
      return;
    }
  }, []);
  return [
    page,
    (next) => {
      if (next === current) return;
      current = next;
      try {
        window.parent.history.pushState(null, '', hrefFor(next) + window.parent.location.search);
      } catch {
        // Lihat restoreUrl.
      }
      setPage(next);
    },
  ];
}
