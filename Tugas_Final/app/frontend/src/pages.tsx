import { DateRangeInput } from '@astryxdesign/core/DateRangeInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ArrowRight } from '@phosphor-icons/react';
import { useMemo, useState, type CSSProperties } from 'react';

import type { Live, Report } from './bridge';
import { DensityChart, Histogram, LineChart } from './charts';
import { f0, f4, fDate, fPct, strata } from './format';
import { Levels } from './Landing';
import { Band, Block, ChartPanel, Legend, Pending } from './ui';
import { LoadError, Verdict, Window } from './Verdict';

const C1 = 'var(--series-1)';
const C2 = 'var(--series-2)';
const C3 = 'var(--series-3)';

/* ---------- Data saham ---------- */

const RANGES = { '6b': '6 bulan', '1t': '1 tahun', sejak2025: 'Sejak 2025', semua: 'Semua' };
type RangeKey = keyof typeof RANGES;

function monthsBefore(last: string, months: number) {
  const d = new Date(`${last}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
}

function startOf(key: RangeKey, last: string) {
  if (key === 'semua') return '';
  if (key === 'sejak2025') return '2025-01-01';
  return monthsBefore(last, key === '6b' ? 6 : 12);
}

function RangePicker({ value, onChange, label }: { value: RangeKey; onChange: (v: RangeKey) => void; label: string }) {
  return (
    <SegmentedControl size="sm" label={label} value={value} onChange={(v) => onChange(v as RangeKey)}>
      {Object.entries(RANGES).map(([k, name]) => (
        <SegmentedControlItem key={k} value={k} label={name} />
      ))}
    </SegmentedControl>
  );
}

export function StockData({ live }: { live: Live }) {
  const [range, setRange] = useState<RangeKey>('sejak2025');
  const p = live.market?.prices;
  const [prev, last] = p?.close.slice(-2) ?? [];
  const head = (
    <Band
      title="Data saham"
      readout={{
        name: 'Harga penutupan, rupiah',
        value: p && f0(last),
        blank: 5,
        note: p
          ? `${last === prev ? 'Sama dengan' : `${last > prev ? 'Naik' : 'Turun'} ${fPct((last / prev - 1) * 100)} dari`} hari bursa sebelumnya, ${fDate(p.dates[p.dates.length - 1])}.`
          : live.error === 'market'
            ? 'Belum tersedia.'
            : 'Mengambil harga terbaru dari Yahoo Finance.',
      }}
    >
      <p>Harga harian PTRO dari Yahoo Finance sejak 2015. Hari tanpa transaksi tidak disertakan di halaman ini.</p>
      {live.error === 'market' && <LoadError error="market" />}
    </Band>
  );
  if (!p)
    return (
      <>
        {head}
        {live.error !== 'market' && (
          <>
            <Pending title="Harga penutupan dan MA21" height={360} />
            <Pending title="Lima hari terakhir" height={210} />
          </>
        )}
      </>
    );

  const from = Math.max(0, p.dates.findIndex((d) => d >= startOf(range, p.dates[p.dates.length - 1])));
  const dates = p.dates.slice(from);
  const price = [
    { name: 'Penutupan', color: C1, values: p.close.slice(from) },
    { name: 'MA21', color: C2, values: p.ma21.slice(from) },
  ];
  const ret = [{ name: 'Log return', color: C1, values: p.logReturn, thin: true }];
  const std = [{ name: 'Simpangan baku 21 hari', color: C1, values: p.std21, thin: true }];
  const tail = p.dates.slice(-5).map((d, k) => {
    const i = p.dates.length - 5 + k;
    return { date: fDate(d), open: f0(p.open[i]), high: f0(p.high[i]), low: f0(p.low[i]), close: f0(p.close[i]), volume: f0(p.volume[i]) };
  });

  return (
    <>
      {head}
      <ChartPanel
        title="Harga penutupan dan MA21"
        note="Dalam rupiah. MA21 adalah rata-rata penutupan 21 hari terakhir."
        series={price}
        labels={dates}
        fmt={f0}
        controls={<RangePicker label="Rentang harga" value={range} onChange={setRange} />}
      >
        <LineChart dates={dates} series={price} fmt={f0} height={360} label="Harga penutupan dan MA21" />
      </ChartPanel>
      <Block title="Lima hari terakhir">
        <Table
          data={tail.reverse()}
          idKey="date"
          density="compact"
          hasHover
          columns={[
            { key: 'date', header: 'Tanggal' },
            { key: 'open', header: 'Buka', align: 'end' },
            { key: 'high', header: 'Tertinggi', align: 'end' },
            { key: 'low', header: 'Terendah', align: 'end' },
            { key: 'close', header: 'Tutup', align: 'end' },
            { key: 'volume', header: 'Volume', align: 'end' },
          ]}
        />
      </Block>
      <ChartPanel title="Log return" note="Perubahan logaritmik harga penutupan dari hari sebelumnya." series={ret} labels={p.dates} fmt={f4}>
        <LineChart dates={p.dates} series={ret} fmt={f4} height={280} label="Log return harian" />
      </ChartPanel>
      <Block title="Sebaran log return" note="Histogram 50 kelas dengan kurva kepadatan (KDE).">
        <Histogram {...live.market!.returns} label="Sebaran log return" />
      </Block>
      <ChartPanel title="Simpangan baku 21 hari" note="Ukuran volatilitas yang menjadi fitur dan target model." series={std} labels={p.dates} fmt={f4}>
        <LineChart dates={p.dates} series={std} fmt={f4} height={280} zero label="Simpangan baku 21 hari" />
      </ChartPanel>
    </>
  );
}

/* ---------- EDA ---------- */

const SPLIT = {
  train: { name: 'Pelatihan', share: '80%', use: 'Melatih model LSTM', color: C1 },
  val: { name: 'Validasi', share: '10%', use: 'Memvalidasi model selama pelatihan', color: C3 },
  test: { name: 'Pengujian', share: '10%', use: 'Mengevaluasi performa model', color: C2 },
} as const;
type SplitKey = keyof typeof SPLIT;
const SPLITS = Object.keys(SPLIT) as SplitKey[];

/** Notasi matematika dengan HTML biasa, agar tampil sama di browser yang belum mendukung MathML. */
function Sym({ name = 'X', sub }: { name?: string; sub?: string }) {
  return (
    <span className="sym">
      <i>{name}</i>
      {sub && <sub>{sub}</sub>}
    </span>
  );
}

const SYMBOL = {
  X_lr: <Sym sub="lr" />,
  X_stdt: <Sym sub="std,t" />,
  Y: <Sym name="Y" />,
};

const VARS = [
  { key: 'X_lr', text: 'Log return saham PTRO', role: 'Variabel independen', chart: 'log return' },
  { key: 'X_stdt', text: 'Simpangan baku bergulir (window 21) pada waktu t', role: 'Variabel independen', chart: 'volatilitas t' },
  { key: 'Y', text: 'Simpangan baku bergulir (window 21) pada waktu t+1', role: 'Variabel dependen', chart: 'volatilitas t+1' },
] as const;

export function Eda({ report }: { report: Report | null }) {
  const panels = useMemo(() => {
    if (!report) return null;
    const { train, val } = report.rows;
    const bounds = { train: [0, train], val: [train, train + val], test: [train + val, report.dates.length] };
    return VARS.map((v) => ({
      ...v,
      series: SPLITS.map((s) => ({
        name: SPLIT[s].name,
        color: SPLIT[s].color,
        thin: true,
        values: report.series[v.key].map((n, i) => (i >= bounds[s][0] && i < bounds[s][1] ? n : null)),
      })),
    }));
  }, [report]);

  return (
    <>
      <Band
        title="EDA"
        readout={{
          name: 'Hari bursa yang dianalisis',
          value: report ? f0(report.dates.length) : undefined,
          blank: 5,
          note: report && `${fDate(report.dates[0])} sampai ${fDate(report.dates[report.dates.length - 1])}.`,
        }}
      >
        <p>
          Exploratory Data Analysis (EDA): variabel penelitian, pembagian data, dan penskalaan sebelum data masuk ke model.
        </p>
      </Band>
      <Block title="Variabel penelitian">
        <Table
          data={VARS.map(({ key, text, role }) => ({ key, text, role }))}
          idKey="key"
          columns={[
            { key: 'key', header: 'Variabel', renderCell: (r) => SYMBOL[r.key] },
            { key: 'text', header: 'Deskripsi' },
            { key: 'role', header: 'Peran' },
          ]}
        />
      </Block>
      <Block
        title="Pembagian dataset"
        note="Urut waktu, tidak diacak. Setiap sekuens memakai 21 hari sebagai masukan, jadi jumlahnya 20 lebih sedikit dari jumlah baris."
      >
        {report && (
          <ol className="split-bar">
            {SPLITS.map((s, i) => {
              const from = SPLITS.slice(0, i).reduce((n, k) => n + report.rows[k], 0);
              return (
                <li key={s} style={{ '--share': report.rows[s] / report.dates.length, '--bar': SPLIT[s].color } as CSSProperties}>
                  <b>{SPLIT[s].name}</b>
                  <span>mulai {fDate(report.dates[from])}</span>
                </li>
              );
            })}
          </ol>
        )}
        <Table
          data={SPLITS.map((s) => ({
            name: SPLIT[s].name,
            share: SPLIT[s].share,
            rows: report ? f0(report.rows[s]) : '…',
            seq: report ? f0(report.sequences[s]) : '…',
            use: SPLIT[s].use,
          }))}
          idKey="name"
          columns={[
            { key: 'name', header: 'Dataset' },
            { key: 'share', header: 'Porsi', align: 'end' },
            { key: 'rows', header: 'Baris', align: 'end' },
            { key: 'seq', header: 'Sekuens', align: 'end' },
            { key: 'use', header: 'Kegunaan' },
          ]}
        />
      </Block>
      <Block title="Penskalaan Min-Max">
        <div className="formula-row">
          <div className="prose">
            <p>
              Min-Max Scaling mengubah rentang data menjadi skala 0 sampai 1 sebelum masuk ke LSTM. Langkah ini penting
              karena neural network sangat sensitif terhadap skala data.
            </p>
            <p>
              Tanpa penskalaan, variabel dengan rentang nilai besar dapat mendominasi pelatihan dan membuat model sulit
              belajar secara optimal.
            </p>
          </div>
          <div className="formula" role="math" aria-label="X scaled sama dengan X dikurangi X min, dibagi X max dikurangi X min">
            <Sym sub="scaled" />
            <span>=</span>
            <span className="frac">
              <span>
                <Sym /> − <Sym sub="min" />
              </span>
              <span>
                <Sym sub="max" /> − <Sym sub="min" />
              </span>
            </span>
          </div>
        </div>
      </Block>
      <Block title="Statistik deskriptif" note="Dihitung dari data yang sudah diskalakan.">
        {report ? (
          <Table
            data={SPLITS.flatMap((s) =>
              VARS.map((v, i) => {
                const [mean, std, median] = report.stats[s][v.key].map(f4);
                return { id: s + v.key, set: i ? '' : SPLIT[s].name, key: v.key, mean, std, median };
              }),
            )}
            idKey="id"
            density="compact"
            columns={[
              { key: 'set', header: 'Dataset', renderCell: (r) => <Text weight="semibold">{r.set}</Text> },
              { key: 'key', header: 'Variabel', renderCell: (r) => SYMBOL[r.key] },
              { key: 'mean', header: 'Rata-rata', align: 'end' },
              { key: 'std', header: 'Simpangan baku', align: 'end' },
              { key: 'median', header: 'Median', align: 'end' },
            ]}
          />
        ) : (
          <Skeleton height={320} />
        )}
      </Block>
      <Block title="Deret waktu X dan Y" note="Nilai berskala. Warna menandai bagian dataset.">
        <Legend series={SPLITS.map((s) => SPLIT[s])} />
        {panels ? (
          panels.map((p) => (
            <div key={p.key} className="multiple">
              <Text weight="semibold">
                {SYMBOL[p.key]}: {p.chart}
              </Text>
              <LineChart
                dates={report!.dates}
                series={p.series}
                height={210}
                fmt={(v) => v.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                label={`Deret waktu ${p.chart}, berskala`}
              />
            </div>
          ))
        ) : (
          <Skeleton height={680} />
        )}
      </Block>
    </>
  );
}

/* ---------- Model LSTM ---------- */

const FLOW = [
  ['Sekuens', '21 hari, 3 fitur'],
  ['LSTM', '128 unit'],
  ['Dropout', '0,2'],
  ['Dense', '1 neuron, menghasilkan koreksi'],
  ['Dikalikan', 'Simpangan baku 20 return yang diketahui'],
  ['Prediksi', 'Volatilitas t+1'],
];

const INPUTS = [
  { name: <Sym sub="lr" />, text: 'Log return harian' },
  { name: <>|<Sym sub="lr" />|</>, text: 'Besar log return, tanpa tanda naik atau turun' },
  { name: <Sym sub="std,t" />, text: 'Volatilitas 21 hari pada waktu t' },
];

const GUESS = {
  today: 'Sama dengan volatilitas hari ini',
  known: 'Simpangan baku 20 return',
  constant: '20 return dikali satu angka tetap',
  lstm: '20 return dikali koreksi LSTM',
} as const;

/** MAE tiap cara menebak; batangnya memakai skala yang sama dan mulai dari nol. */
function Compare({ data }: { data: Report['compare'] }) {
  const keys = Object.keys(GUESS) as (keyof typeof GUESS)[];
  const max = Math.max(...keys.map((k) => data[k].mae));
  return (
    <table className="compare">
      <thead>
        <tr>
          <th scope="col">Cara menebak volatilitas besok</th>
          <th scope="col">MAE</th>
          <th scope="col">RMSE</th>
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => (
          <tr key={k} className={k === 'lstm' ? 'compare-on' : undefined}>
            <th scope="row">
              {GUESS[k]}
              <span className="compare-bar" style={{ width: `${(data[k].mae / max) * 100}%` }} />
            </th>
            <td>{f4(data[k].mae)}</td>
            <td>{f4(data[k].rmse)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const CONFIG = [
  ['Layer LSTM', '128 unit', 'Mempelajari pola deret waktu'],
  ['Layer dropout', '0,2', 'Mengurangi overfitting'],
  ['Layer dense', '1 neuron keluaran', 'Menghasilkan koreksi volatilitas'],
  ['Optimizer', 'Adam', 'Mengoptimalkan parameter model'],
  ['Fungsi loss', 'Mean Absolute Error (MAE)', 'Mengukur galat prediksi'],
  ['Batch size', '32', 'Jumlah data per langkah pelatihan'],
  ['Epoch', '100', 'Batas iterasi pelatihan'],
  ['Early stopping', 'Patience = 8', 'Menghentikan pelatihan otomatis'],
].map(([part, value, role]) => ({ part, value, role }));

export function Lstm({ report }: { report: Report | null }) {
  const n4 = (v: number) => f4(v);
  const loss = report && [
    { name: 'Loss pelatihan', color: C1, values: report.loss.map((l) => l[0]) },
    { name: 'Loss validasi', color: C2, values: report.loss.map((l) => l[1]) },
  ];
  const epochs = useMemo(() => report?.loss.map((_, i) => i + 1) ?? [], [report]);
  const best = report ? report.loss.reduce((b, l, i) => (l[1] < report.loss[b][1] ? i : b), 0) : 0;
  const test = report && [
    { name: 'Aktual', color: C1, values: report.test.actual },
    { name: 'Prediksi', color: C2, values: report.test.pred },
  ];
  return (
    <>
      <Band
        title="Model LSTM"
        readout={{
          name: 'Rata-rata meleset (MAE) di data uji',
          value: report ? f4(report.mae) : undefined,
          note: 'Volatilitas berskala 0 sampai 1.',
        }}
      >
        <p>
          Long Short-Term Memory (LSTM) mempelajari pola log return dan volatilitas 21 hari terakhir untuk memprediksi
          volatilitas hari berikutnya.
        </p>
      </Band>
      <Block
        title="Cara model memprediksi"
        note="Volatilitas besok dihitung dari 21 return, dan 20 di antaranya sudah diketahui hari ini. LSTM hanya memprediksi koreksinya."
      >
        <ol className="flow">
          {FLOW.map(([name, value]) => (
            <li key={name}>
              <b>{name}</b>
              <span>{value}</span>
              <ArrowRight className="flow-arrow" weight="bold" aria-hidden />
            </li>
          ))}
        </ol>
        <dl className="inputs">
          {INPUTS.map((f) => (
            <div key={f.text}>
              <dt>{f.name}</dt>
              <dd>{f.text}</dd>
            </div>
          ))}
        </dl>
      </Block>
      <Block title="Arsitektur dan konfigurasi">
        <Table
          data={CONFIG}
          idKey="part"
          density="compact"
          columns={[
            { key: 'part', header: 'Komponen' },
            { key: 'value', header: 'Konfigurasi' },
            { key: 'role', header: 'Fungsi' },
          ]}
        />
      </Block>
      {report && loss && test ? (
        <>
          <ChartPanel
            title="Loss pelatihan dan validasi"
            note={`Pelatihan berhenti di epoch ${report.loss.length}. Bobot terbaik diambil dari epoch ${best + 1}, saat loss validasi ${f4(report.loss[best][1])}.`}
            series={loss}
            labels={epochs.map(String)}
            head="Epoch"
            fmt={n4}
          >
            <LineChart epochs={epochs} series={loss} fmt={n4} height={300} label="Loss pelatihan dan validasi per epoch" />
          </ChartPanel>
          <ChartPanel
            title="Aktual dan prediksi pada data uji"
            note={
              <>
                Volatilitas berskala pada {f0(report.sequences.test)} sekuens uji. MAE <b>{f4(report.mae)}</b>, RMSE{' '}
                <b>{f4(report.rmse)}</b>, dalam satuan skala 0 sampai 1. Lonjakan mendadak masih terlambat satu hari karena bergantung pada harga besok.
              </>
            }
            series={test}
            labels={report.test.dates}
            fmt={f4}
          >
            <LineChart
              dates={report.test.dates}
              series={test}
              fmt={(v) => v.toLocaleString('id-ID', { maximumFractionDigits: 3 })}
              height={360}
              label="Volatilitas aktual dan prediksi pada data uji"
            />
          </ChartPanel>
          <Block
            title="Dibandingkan cara sederhana"
            note="Makin pendek batangnya, makin dekat tebakannya. Sebagian besar ketepatan berasal dari 20 return yang sudah diketahui; koreksi LSTM setara dengan satu angka tetap."
          >
            <Compare data={report.compare} />
          </Block>
        </>
      ) : (
        <>
          <Pending title="Loss pelatihan dan validasi" height={300} />
          <Pending title="Aktual dan prediksi pada data uji" height={360} />
        </>
      )}
    </>
  );
}

/* ---------- Prakiraan ---------- */

type Range = { start: string; end: string };
const RECENT = 42;

export function Forecasting({ live }: { live: Live }) {
  const vol = live.market?.volatility;
  const { forecast } = live;
  const [picked, setPicked] = useState<Range | null>(null);
  const layers = useMemo(() => (vol ? strata(vol.percentiles) : []), [vol]);
  if (!vol)
    return (
      <>
        <Verdict live={live} />
        {!live.error && <Pending title="Dua bulan terakhir" height={380} />}
      </>
    );

  const min = vol.dates[0];
  const max = vol.dates[vol.dates.length - 1];
  const range = picked ?? { start: min, end: max };
  const keep = vol.dates.map((d) => d >= range.start && d <= range.end);
  const dates = vol.dates.filter((_, i) => keep[i]);
  const values = vol.values.filter((_, i) => keep[i]);
  const series = [{ name: 'Volatilitas 21 hari', color: C1, values, thin: dates.length > 700 }];
  const at = (p: number) => vol.percentiles.find((d) => d.p === p)!.value;

  return (
    <>
      <Verdict live={live} />
      <Block
        title="Dua bulan terakhir"
        note={`Volatilitas 21 hari selama ${RECENT} hari bursa terakhir, di atas kelas risikonya.`}
      >
        <LineChart
          dates={vol.dates.slice(-RECENT)}
          series={[{ name: 'Volatilitas 21 hari', color: C1, values: vol.values.slice(-RECENT) }]}
          layers={layers}
          marker={
            forecast ? { value: forecast.predicted, from: forecast.latest, name: `t+1: ${f4(forecast.predicted)}` } : undefined
          }
          fmt={f4}
          height={380}
          label="Volatilitas 21 hari PTRO di atas kelas risiko, dengan prediksi t+1"
        />
      </Block>
      {forecast?.returns ? (
        <Block
          title="Cara angka ini dihitung"
          note="Volatilitas besok memakai 21 return. Return tertua keluar, 20 tetap, dan satu baru diketahui besok. LSTM memperkirakan pengaruhnya."
        >
          <Window forecast={forecast} />
        </Block>
      ) : (
        !live.error && !forecast && <Pending title="Cara angka ini dihitung" height={240} />
      )}
      <Block
        title="Klasifikasi risiko"
        note="Batasnya persentil volatilitas PTRO sejak 2015. Persentase menunjukkan porsi hari bursa di tiap kelas."
      >
        <Levels layers={layers} now={forecast?.risk} />
      </Block>
      <ChartPanel
        title="Riwayat volatilitas"
        note={
          dates.length ? (
            <>
              Rata-rata <b>{f4(values.reduce((a, b) => a + b, 0) / values.length)}</b>, tertinggi{' '}
              <b>{f4(Math.max(...values))}</b>, terendah <b>{f4(Math.min(...values))}</b> dalam rentang yang dipilih.
            </>
          ) : (
            'Tidak ada hari bursa dalam rentang ini.'
          )
        }
        series={series}
        labels={dates}
        fmt={f4}
        controls={
          <DateRangeInput
            label="Rentang tanggal"
            isLabelHidden
            size="sm"
            value={range as never}
            min={min as never}
            max={max as never}
            weekStartsOn={1}
            hasClear={picked !== null}
            presets={[
              { label: '6 bulan', getRange: () => ({ start: monthsBefore(max, 6), end: max }) as never },
              { label: '1 tahun', getRange: () => ({ start: monthsBefore(max, 12), end: max }) as never },
              { label: '5 tahun', getRange: () => ({ start: monthsBefore(max, 60), end: max }) as never },
              { label: 'Semua', getRange: () => ({ start: min, end: max }) as never },
            ]}
            onChange={(v) => setPicked(v as Range | null)}
          />
        }
      >
        {dates.length > 1 ? (
          <LineChart dates={dates} series={series} layers={layers} fmt={f4} height={360} label="Riwayat volatilitas 21 hari" />
        ) : (
          <EmptyState title="Rentang terlalu pendek" description="Pilih rentang yang memuat sedikitnya dua hari bursa." />
        )}
      </ChartPanel>
      <Block
        title="Sebaran volatilitas"
        note={
          <>
            Batas kelas risiko: P25 <b>{f4(at(25))}</b>, P50 <b>{f4(at(50))}</b>, P75 <b>{f4(at(75))}</b>, P95{' '}
            <b>{f4(at(95))}</b>.
          </>
        }
      >
        <DensityChart kde={vol.kde} percentiles={vol.percentiles} layers={layers} label="Sebaran volatilitas 21 hari per kelas risiko" />
      </Block>
    </>
  );
}
