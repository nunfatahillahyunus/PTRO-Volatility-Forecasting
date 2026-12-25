import { Button } from '@astryxdesign/core/Button';
import { ArrowRight } from '@phosphor-icons/react';
import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react';

import { hrefFor, type Live, type Page, type Report, type Risk } from './bridge';
import { LineChart } from './charts';
import { f0, f4, fDate, fPct, RISK, strata, type Stratum } from './format';
import batubara from './photos/batubara.webp';
import pusatOperasi from './photos/pusat-operasi.webp';
import tambang from './photos/tambang.webp';
import truk from './photos/truk.webp';
import { Legend } from './ui';
import { LoadError } from './Verdict';

export type Go = (page: Page) => void;

/** Klik biasa pindah halaman tanpa muat ulang; klik dengan Ctrl/Cmd tetap membuka tab baru. */
export const visit = (page: Page, go: Go) => ({
  href: hrefFor(page),
  onClick: (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(page);
  },
});

const turn = (order: number) => ({ '--turn': order }) as CSSProperties;

/* ---------- Judul: dua baris berisi 16 keping, atau empat baris berisi 11 di ponsel ---------- */

const WIDE = ['PTRO VOLATILITY ', 'FORECASTING LSTM'];
const NARROW = ['PTRO       ', 'VOLATILITY ', 'FORECASTING', 'LSTM       '];

function Flaps({ rows, className }: { rows: string[]; className: string }) {
  return (
    <span className={`flaps ${className}`} aria-hidden style={{ '--cols': rows[0].length } as CSSProperties}>
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) => (
          <span key={`${r}-${c}`} className="flap" style={turn(c + r * 3)}>
            {ch}
          </span>
        )),
      )}
    </span>
  );
}

/* ---------- Papan tahun x bulan ---------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

type Cell = { value: number; risk: Risk; name: string };
type BoardData = { years: string[]; cells: Map<string, Cell>; layers: Stratum[] };

function quantile(sorted: number[], p: number) {
  const at = (sorted.length - 1) * p;
  const lo = Math.floor(at);
  return sorted[lo] + ((sorted[lo + 1] ?? sorted[lo]) - sorted[lo]) * (at - lo);
}

/** Riwayat langsung bila sudah ada; sebelum itu data penelitian yang tersimpan. */
function useBoard(live: Live, report: Report | null): BoardData | null {
  const vol = live.market?.volatility;
  return useMemo(() => {
    if (!vol && !report) return null;
    const dates = vol?.dates ?? report!.dates;
    let values = vol?.values;
    if (!values) {
      const [min, max] = report!.volRange;
      values = report!.series.X_stdt.map((v) => min + v * (max - min));
    }
    const sorted = [...values].sort((a, b) => a - b);
    const layers = strata(
      vol?.percentiles ?? [25, 75, 95].map((p) => ({ p, value: quantile(sorted, p / 100), density: 0 })),
    );
    const sums = new Map<string, [number, number]>();
    dates.forEach((d, i) => {
      const [sum, n] = sums.get(d.slice(0, 7)) ?? [0, 0];
      sums.set(d.slice(0, 7), [sum + values[i], n + 1]);
    });
    const cells = new Map(
      [...sums].map(([key, [sum, n]]): [string, Cell] => {
        const value = sum / n;
        return [key, { value, risk: layers.find((l) => value >= l.from)!.risk, name: monthName.format(new Date(`${key}-01T00:00:00Z`)) }];
      }),
    );
    return { years: [...new Set(dates.map((d) => d.slice(0, 4)))], cells, layers };
  }, [vol, report]);
}

function Board({ board }: { board: BoardData | null }) {
  const [at, setAt] = useState<Cell | null>(null);
  if (!board) return <div className="board board-wait" />;
  return (
    <div className="board">
      <div className="board-bar">
        <p aria-live="polite">
          {at ? (
            <>
              <b>{at.name}</b>: {f4(at.value)}, {RISK[at.risk].name.toLowerCase()}
            </>
          ) : (
            'Rata-rata volatilitas 21 hari PTRO per bulan'
          )}
        </p>
        <ul className="board-key">
          {[...board.layers].reverse().map((l) => (
            <li key={l.risk}>
              <i className={`flap-${l.risk}`} />
              {RISK[l.risk].name} <span>{l.range}</span>
            </li>
          ))}
        </ul>
      </div>
      <table onPointerLeave={() => setAt(null)}>
        <caption className="sr">Rata-rata volatilitas 21 hari PTRO per bulan</caption>
        <thead>
          <tr>
            <td />
            {MONTHS.map((m) => (
              <th key={m} scope="col">
                <abbr title={m}>{m}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {board.years.map((yr, r) => (
            <tr key={yr}>
              <th scope="row">{yr}</th>
              {MONTHS.map((m, c) => {
                const cell = board.cells.get(`${yr}-${String(c + 1).padStart(2, '0')}`);
                return (
                  <td key={m}>
                    <span
                      className={cell ? `flap flap-${cell.risk}` : 'flap'}
                      style={turn(6 + c + r)}
                      onPointerEnter={() => setAt(cell ?? null)}
                      onPointerDown={() => setAt(cell ?? null)}
                    >
                      {cell && <span>{short.format(cell.value)}</span>}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Keping t+1: berputar saat model selesai menghitung. */
function Next({ live }: { live: Live }) {
  const { forecast, error, market } = live;
  if (error)
    return (
      <div className="next">
        <LoadError error={error} />
      </div>
    );
  const digits = forecast ? f4(forecast.predicted) : '      ';
  const same = forecast && Math.abs(forecast.changePct) < 0.05;
  return (
    <div className="next">
      <p className="next-name">Prediksi volatilitas t+1</p>
      <p className="next-digits" aria-label={forecast ? digits : undefined}>
        {[...digits].map((d, i) => (
          <span key={`${i}${d}`} aria-hidden className={forecast ? `flap flap-${forecast.risk}` : 'flap'} style={turn(i * 2)}>
            {d}
          </span>
        ))}
      </p>
      <p>
        {forecast ? (
          <>
            <b>{RISK[forecast.risk].name}.</b>{' '}
            {same ? 'Hampir sama dengan' : `${forecast.changePct > 0 ? 'Naik' : 'Turun'} ${fPct(forecast.changePct)} dari`}{' '}
            {f4(forecast.latest)} <span className="nowrap">pada {fDate(forecast.date)}.</span>
          </>
        ) : market ? (
          'Model sedang menghitung prediksi.'
        ) : (
          'Mengambil harga terbaru dari Yahoo Finance.'
        )}
      </p>
    </div>
  );
}

/* ---------- PTRO saat ini ---------- */

const YEAR = 252; // hari bursa
const MONTH = 21;

function Now({ live, board }: { live: Live; board: BoardData | null }) {
  const { market } = live;
  const year = useMemo(
    () =>
      market && {
        dates: market.prices.dates.slice(-YEAR),
        series: [{ name: 'Penutupan', color: 'var(--green)', values: market.prices.close.slice(-YEAR) }],
      },
    [market],
  );
  if (!market || !year)
    return (
      <p>
        {live.error
          ? 'Harga terbaru belum bisa diambil. Tekan “Coba lagi” di bagian atas halaman.'
          : 'Mengambil harga terbaru dari Yahoo Finance.'}
      </p>
    );

  const { dates, close, high, low } = market.prices;
  const price = close[close.length - 1];
  const change = (price / close[close.length - 1 - MONTH] - 1) * 100;
  const vol = market.volatility.values;
  const now = vol[vol.length - 1];
  const calmer = (vol.filter((v) => v < now).length / vol.length) * 100;
  const months = [...(board?.cells.values() ?? [])].sort((a, b) => a.value - b.value);
  const rows = [
    ['Rentang harga 1 tahun', `Rp${f0(Math.min(...low.slice(-YEAR)))} sampai Rp${f0(Math.max(...high.slice(-YEAR)))}`],
    ['Volatilitas 21 hari', `${f4(now)}, lebih tinggi dari ${f0(calmer)}% hari sejak 2015`],
  ];
  if (months.length) {
    const [calm, wild] = [months[0], months[months.length - 1]];
    rows.push(
      ['Bulan paling bergejolak', `${wild.name} (${f4(wild.value)})`],
      ['Bulan paling tenang', `${calm.name} (${f4(calm.value)})`],
    );
  }
  return (
    <>
      <p className="big" data-show>
        PTRO ditutup di Rp{f0(price)} pada <span className="nowrap">{fDate(dates[dates.length - 1])}</span>, {change < 0 ? 'turun' : 'naik'} {fPct(change)}{' '}
        dalam <span className="nowrap">{MONTH} hari bursa</span>.
      </p>
      <LineChart dates={year.dates} series={year.series} fmt={f0} height={260} label="Harga penutupan PTRO satu tahun terakhir" />
      <Facts rows={rows} />
    </>
  );
}

/* ---------- Arti kelas risiko ---------- */

/** Porsi hari bursa mengikuti batas persentil P25, P75, dan P95. */
const SHARE: Record<Risk, number> = { low: 25, medium: 50, high: 20, extreme: 5 };

export function Levels({ layers, now }: { layers: Stratum[]; now?: Risk }) {
  return (
    <ol className="levels" data-show>
      {[...layers].reverse().map((l) => (
        <li key={l.risk}>
          <span className={`level-flap flap-${l.risk}`}>{SHARE[l.risk]}%</span>
          <div>
            <b>{RISK[l.risk].name}</b>
            <p>{RISK[l.risk].note}</p>
          </div>
          <span className="level-range">
            {l.range}
            {now === l.risk && <em>Prediksi t+1 di sini</em>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Seberapa dekat prediksinya ---------- */

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

function Accuracy({ report }: { report: Report }) {
  const { series, mae, naive } = useMemo(() => {
    const [min, max] = report.volRange;
    const { actual, pred } = report.test;
    const real = (v: number[]) => v.map((x) => min + x * (max - min));
    // Pembanding: volatilitas besok dianggap sama dengan hari ini.
    const known = report.series.X_stdt.slice(-actual.length);
    const miss = (guess: number[]) => mean(actual.map((a, i) => Math.abs(a - guess[i]))) * (max - min);
    return {
      series: [
        { name: 'Aktual', color: 'var(--green)', values: real(actual) },
        { name: 'Prediksi', color: 'var(--rust)', values: real(pred) },
      ],
      mae: miss(pred),
      naive: miss(known),
    };
  }, [report]);
  return (
    <>
      <p className="big" data-show>
        Pada {f0(report.test.actual.length)} hari data uji, prediksi LSTM rata-rata meleset {f4(mae)} dari volatilitas sebenarnya.
      </p>
      <p data-show>
        Sebagai pembanding, menganggap volatilitas besok sama dengan hari ini meleset {f4(naive)}. Lonjakan mendadak tetap
        tidak bisa ditebak sehari sebelumnya, jadi gunakan prediksi ini sebagai gambaran tingkat risiko.
      </p>
      <div>
        <Legend series={series} />
        <LineChart
          dates={report.test.dates}
          series={series}
          fmt={f4}
          height={300}
          label="Volatilitas aktual dan prediksi LSTM pada data uji"
        />
      </div>
    </>
  );
}

/* ---------- Isi: semuanya dari halaman Ringkasan yang sudah ada ---------- */

const PROFILE = [
  ['Kode saham', 'PTRO.JK'],
  ['Sektor', 'Energy'],
  ['Subsektor', 'Minyak, Gas, dan Batubara'],
  ['Tanggal pencatatan', fDate('1990-05-21')],
];

const DATASET = [
  ['Periode', '2015 sampai sekarang'],
  ['Variabel', 'Close'],
  ['Fitur', 'Log return dan volatilitas t'],
  ['Target', 'Volatilitas t+1'],
];

const FLOW = ['Pengumpulan data', 'EDA', 'Feature engineering', 'Pembagian data', 'Pemodelan LSTM', 'Evaluasi', 'Prakiraan'];

const FEATURES: { page: Page; name: string; text: string }[] = [
  { page: 'Stock_Data', name: 'Data saham', text: 'Harga historis, volume, dan visualisasi harga.' },
  { page: 'EDA', name: 'EDA', text: 'Analisis return, analisis volatilitas, dan klasifikasi risiko.' },
  { page: 'LSTM', name: 'Model LSTM', text: 'Arsitektur model, proses pelatihan, dan metrik evaluasi.' },
  { page: 'Forecasting', name: 'Prakiraan', text: 'Prediksi volatilitas dan penilaian risiko.' },
];

function Facts({ rows }: { rows: string[][] }) {
  return (
    <dl className="facts" data-show>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Gradasi lurus dari warna satu bagian ke warna bagian berikutnya. */
function Blend({ from, to }: Record<'from' | 'to', 'green' | 'pale' | 'white'>) {
  const deep = from === 'green' || to === 'green';
  return <div aria-hidden className={deep ? 'blend blend-deep' : 'blend'} style={{ '--from': `var(--${from})`, '--to': `var(--${to})` } as CSSProperties} />;
}

/** Menandai blok [data-show] saat masuk layar, sekali saja; geraknya diatur di landing.css. */
function useShowOnScroll(ready: string) {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute('data-seen', '');
          seen.unobserve(target);
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    document.querySelectorAll('[data-show]:not([data-seen])').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
    // Bagian yang menunggu data baru ada setelah datanya tiba.
  }, [ready]);
}

export function Landing({ live, report, go }: { live: Live; report: Report | null; go: Go }) {
  const board = useBoard(live, report);
  useShowOnScroll(`${!!live.market} ${!!report}`);
  return (
    <>
      <section className="hero">
        <div className="hero-top">
          <img className="hero-photo" src={tambang} alt="" width={1500} height={775} />
          <h1>
            <span className="sr">PTRO Volatility Forecasting LSTM</span>
            <Flaps rows={WIDE} className="flaps-wide" />
            <Flaps rows={NARROW} className="flaps-narrow" />
          </h1>
          <div className="hero-row">
            <div className="hero-say">
              <p>
                Sistem ini dikembangkan untuk menganalisis dan memprediksi volatilitas saham PT Petrosea Tbk (PTRO)
                menggunakan model Long Short-Term Memory (LSTM).
              </p>
              <div className="hero-actions">
                <Button className="cta" size="lg" label="Lihat prakiraan" endContent={<ArrowRight />} {...visit('Forecasting', go)} />
                <Button className="cta-quiet" size="lg" variant="ghost" label="Lihat data saham" {...visit('Stock_Data', go)} />
              </div>
            </div>
            <Next live={live} />
          </div>
        </div>
        <Board board={board} />
      </section>

      <Blend from="green" to="pale" />

      <section className="pale">
        <div className="wrap split">
          <h2 data-show>PTRO saat ini</h2>
          <div className="split-main">
            <Now live={live} board={board} />
          </div>
        </div>
      </section>

      <Blend from="pale" to="white" />

      <section className="wrap split">
        <div className="split-side">
          <h2 data-show>Arti kelas risiko</h2>
          <p data-show>
            Batasnya memakai persentil volatilitas PTRO sendiri. Persentase menunjukkan porsi hari bursa sejak 2015 di tiap kelas.
          </p>
        </div>
        {board && <Levels layers={board.layers} now={live.forecast?.risk} />}
      </section>

      <Blend from="white" to="pale" />

      <section className="goal">
        <div className="wrap" data-show>
          <div className="goal-say">
            <h2>Tujuan proyek</h2>
            <p>
              Membangun model LSTM untuk memprediksi volatilitas saham PTRO berdasarkan data historis, sehingga dapat membantu
              investor memahami tingkat risiko pasar secara lebih terukur.
            </p>
          </div>
          <img className="photo" src={batubara} alt="Alat berat Petrosea di timbunan batu bara" width={726} height={500} loading="lazy" />
        </div>
      </section>

      <Blend from="pale" to="white" />

      <section className="wrap about">
        <div className="about-side" data-show>
          <h2>Tentang PTRO</h2>
          <img className="photo" src={truk} alt="Truk angkut dan ekskavator Petrosea di area tambang" width={750} height={1037} loading="lazy" />
        </div>
        <div className="about-main">
          <p className="big" data-show>
            PT Petrosea Tbk (PTRO) merupakan perusahaan yang bergerak di bidang jasa pertambangan, rekayasa, konstruksi, dan
            logistik.
          </p>
          <p data-show>
            Saham PTRO termasuk salah satu saham sektor pertambangan yang memiliki karakteristik volatilitas yang cukup tinggi
            sehingga menarik untuk dianalisis dari perspektif risiko investasi.
          </p>
          <Facts rows={PROFILE} />
        </div>
      </section>

      <Blend from="white" to="pale" />

      <section className="pale">
        <div className="wrap split">
          <h2 data-show>Seberapa dekat prediksinya</h2>
          <div className="split-main">{report && <Accuracy report={report} />}</div>
        </div>
      </section>

      <Blend from="pale" to="white" />

      <section className="wrap work">
        <h2 data-show>Alur analisis</h2>
        <p data-show>
          Data historis PTRO diperoleh dari Yahoo Finance, kemudian dilakukan Exploratory Data Analysis (EDA), feature
          engineering, training model LSTM, evaluasi performa model, dan forecasting volatilitas.
        </p>
        <ol className="flow-strip" data-show>
          {FLOW.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ol>
        <div className="data-side" data-show>
          <h2>Dataset</h2>
          <img className="photo" src={pusatOperasi} alt="Pusat operasi jarak jauh Petrosea memantau data tambang" width={1500} height={775} loading="lazy" />
        </div>
        <Facts rows={DATASET} />
      </section>

      <Blend from="white" to="green" />

      <section className="features">
        <div className="wrap">
          <h2 data-show>Fitur aplikasi</h2>
          <ul data-show>
            {FEATURES.map((f) => (
              <li key={f.page}>
                <a {...visit(f.page, go)}>
                  <b>{f.name}</b>
                  <span>{f.text}</span>
                  <ArrowRight aria-hidden size={36} weight="bold" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Blend from="green" to="white" />
    </>
  );
}
