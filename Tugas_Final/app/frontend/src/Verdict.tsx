import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { ArrowClockwise, Gauge, ShieldCheck, Warning, WarningOctagon } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';

import { retry, type Forecast, type Live } from './bridge';
import { f4, fDate, fPct, PLACE, RISK } from './format';
import { Band } from './ui';

const ICON = { low: ShieldCheck, medium: Gauge, high: Warning, extreme: WarningOctagon };

export function LoadError({ error }: { error: Live['error'] }) {
  if (!error) return null;
  const market = error === 'market';
  return (
    <Banner
      status="error"
      title={market ? 'Data PTRO.JK tidak bisa diambil dari Yahoo Finance' : 'Model LSTM gagal menghitung prediksi'}
      description={
        market
          ? 'Halaman EDA dan Model LSTM tetap bisa dibuka karena memakai data penelitian yang tersimpan.'
          : 'Grafik harga dan volatilitas tetap tersedia. Hanya prediksi t+1 yang belum ada.'
      }
      endContent={<Button label="Coba lagi" size="sm" icon={<ArrowClockwise />} onClick={retry} />}
    />
  );
}

/** Kepala halaman Prakiraan: kelas risiko sebagai kalimat, angkanya di keping. */
export function Verdict({ live }: { live: Live }) {
  const { market, forecast, error } = live;
  const Glyph = forecast && ICON[forecast.risk];
  // Di bawah 0,05% kedua angka tampil sama sampai empat desimal.
  const change =
    forecast &&
    (Math.abs(forecast.changePct) < 0.05
      ? 'hampir sama dengan'
      : `${forecast.changePct > 0 ? 'naik' : 'turun'} ${fPct(forecast.changePct)} dari`);

  return (
    <Band
      title="Prakiraan"
      readout={{
        name: 'Prediksi volatilitas t+1',
        value: forecast ? f4(forecast.predicted) : undefined,
        risk: forecast?.risk,
        note: forecast ? (
          <>
            {change![0].toUpperCase() + change!.slice(1)} {f4(forecast.latest)} pada {fDate(forecast.date)}.
          </>
        ) : error ? (
          'Belum tersedia.'
        ) : market ? (
          'Model sedang menghitung prediksi.'
        ) : (
          'Mengambil harga terbaru dari Yahoo Finance.'
        ),
      }}
    >
      {forecast && Glyph ? (
        <>
          <p className="verdict">
            <Glyph weight="fill" aria-hidden /> {RISK[forecast.risk].name} untuk hari bursa berikutnya
          </p>
          <p>
            Angka ini berada {PLACE[forecast.risk]} dari riwayat volatilitas PTRO sendiri sejak 2015.{' '}
            {RISK[forecast.risk].note}
          </p>
        </>
      ) : error ? (
        <LoadError error={error} />
      ) : (
        <p>Volatilitas 21 hari PTRO untuk hari bursa berikutnya, dibandingkan dengan riwayatnya sendiri sejak 2015.</p>
      )}
    </Band>
  );
}

const pct1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ret = (v: number) => pct1.format(Math.round(v * 1000) / 10 + 0); // + 0 membuang tanda pada -0
const n3 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Jendela 21 return: satu keluar besok, 20 tetap, satu belum diketahui. */
export function Window({ forecast }: { forecast: Forecast }) {
  const [at, setAt] = useState<number | null>(null);
  if (!forecast.returns) return null;
  const { dates, values } = forecast.returns;
  const say = (i: number): ReactNode =>
    i === values.length ? (
      'Hari bursa berikutnya: belum diketahui'
    ) : (
      <>
        <b>{fDate(dates[i])}</b>: return {ret(values[i])}%{i === 0 && ', tidak dihitung lagi besok'}
      </>
    );
  return (
    <>
      <div className="window">
        <p className="window-at" aria-live="polite">
          {at === null ? 'Return harian PTRO, dalam persen' : say(at)}
        </p>
        <ol onPointerLeave={() => setAt(null)}>
          {[...values, null].map((v, i) => (
            <li
              key={i}
              className={i === 0 ? 'cell cell-out' : v === null ? 'cell cell-next' : 'cell'}
              onPointerEnter={() => setAt(i)}
              onPointerDown={() => setAt(i)}
            >
              <span aria-hidden>{v === null ? '?' : ret(v)}</span>
              <span className="sr">{say(i)}</span>
            </li>
          ))}
        </ol>
        <ul className="legend">
          <li>
            <span className="cell cell-out" /> Keluar dari hitungan besok
          </li>
          <li>
            <span className="cell" /> 20 return yang sudah diketahui
          </li>
          <li>
            <span className="cell cell-next" /> Return besok
          </li>
        </ul>
      </div>
      <dl className="sum">
        <div>
          <dt>Simpangan baku 20 return</dt>
          <dd>{f4(forecast.known)}</dd>
        </div>
        <span aria-label="dikali">×</span>
        <div>
          <dt>Koreksi dari LSTM</dt>
          <dd>{n3.format(forecast.predicted / forecast.known)}</dd>
        </div>
        <span aria-label="sama dengan">=</span>
        <div className="sum-end">
          <dt>Prediksi t+1</dt>
          <dd>{f4(forecast.predicted)}</dd>
        </div>
      </dl>
    </>
  );
}
