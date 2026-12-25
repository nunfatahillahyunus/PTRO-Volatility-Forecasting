import type { Percentile, Risk } from './bridge';

const nf = (o: Intl.NumberFormatOptions) => new Intl.NumberFormat('id-ID', o);
const n4 = nf({ minimumFractionDigits: 4, maximumFractionDigits: 4 });
const n0 = nf({ maximumFractionDigits: 0 });
const pct = nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const long = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const f4 = (v: number) => n4.format(v);
export const f0 = (v: number) => n0.format(v);
export const fPct = (v: number) => `${pct.format(Math.abs(v))}%`;
export const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const fDate = (iso: string) => long.format(day(iso));

export const RISK: Record<Risk, { name: string; note: string }> = {
  low: { name: 'Risiko rendah', note: 'Volatilitas pasar sedang berada dalam rentang yang relatif stabil.' },
  medium: { name: 'Risiko sedang', note: 'Volatilitas berada dalam rentang historis yang normal.' },
  high: { name: 'Risiko tinggi', note: 'Ketidakpastian pasar sedang meningkat.' },
  extreme: { name: 'Risiko ekstrem', note: 'Volatilitas sangat tinggi. Bertransaksilah dengan hati-hati.' },
};

export type Stratum = { risk: Risk; from: number; to: number; range: string };

/** Lapisan risiko dari persentil PTRO sendiri: < P25, P25-P75, P75-P95, >= P95. */
export function strata(percentiles: Percentile[]): Stratum[] {
  const at = (p: number) => percentiles.find((d) => d.p === p)!.value;
  const [a, b, c] = [at(25), at(75), at(95)];
  return [
    { risk: 'extreme', from: c, to: Infinity, range: `≥ ${f4(c)}` },
    { risk: 'high', from: b, to: c, range: `${f4(b)}–${f4(c)}` },
    { risk: 'medium', from: a, to: b, range: `${f4(a)}–${f4(b)}` },
    { risk: 'low', from: -Infinity, to: a, range: `< ${f4(a)}` },
  ];
}

export const PLACE: Record<Risk, string> = {
  low: 'di bawah P25',
  medium: 'di antara P25 dan P75',
  high: 'di antara P75 dan P95',
  extreme: 'di atas P95',
};
