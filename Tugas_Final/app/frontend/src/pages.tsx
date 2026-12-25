import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { DateRangeInput } from '@astryxdesign/core/DateRangeInput';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ArrowRight } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';

import type { Live, Report } from './bridge';
import { DensityChart, Histogram, LineChart } from './charts';
import { f0, f4, fDate, RISK, strata } from './format';
import { Block, ChartPanel, Legend, PageHead, Pending } from './ui';
import { LoadError, RiskIcon, Verdict } from './Verdict';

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
  const head = (
    <PageHead title="Data saham PTRO">
      Harga harian dari Yahoo Finance sejak 2015. Hari tanpa transaksi tidak disertakan di halaman ini.
    </PageHead>
  );
  if (!p)
    return (
      <>
        {head}
        {live.error === 'market' ? (
          <LoadError error="market" />
        ) : (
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
        <Card>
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
        </Card>
      </Block>
      <ChartPanel title="Log return" note="Perubahan logaritmik harga penutupan dari hari sebelumnya." series={ret} labels={p.dates} fmt={f4}>
        <LineChart dates={p.dates} series={ret} fmt={f4} height={280} label="Log return harian" />
      </ChartPanel>
      <Block title="Sebaran log return" note="Histogram 50 kelas dengan kurva kepadatan (KDE).">
        <Card>
          <Histogram {...live.market!.returns} label="Sebaran log return" />
        </Card>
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
      <PageHead title="Analisis data eksploratif">
        Variabel penelitian, pembagian data, dan penskalaan sebelum data masuk ke model.
      </PageHead>
      <Block title="Variabel penelitian">
        <Card>
          <Table
            data={VARS.map(({ key, text, role }) => ({ key, text, role }))}
            idKey="key"
            columns={[
              { key: 'key', header: 'Variabel', renderCell: (r) => SYMBOL[r.key] },
              { key: 'text', header: 'Deskripsi' },
              { key: 'role', header: 'Peran' },
            ]}
          />
        </Card>
      </Block>
      <Block
        title="Pembagian dataset"
        note="Setiap sekuens memakai 21 hari sebagai masukan, jadi jumlah sekuens lebih sedikit 20 dari jumlah baris."
      >
        <Card>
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
        </Card>
      </Block>
      <Block title="Penskalaan Min-Max">
        <div className="formula-row">
          <div className="prose">
            <Text as="p">
              Min-Max Scaling mengubah rentang data menjadi skala 0 sampai 1 sebelum masuk ke LSTM. Langkah ini penting
              karena neural network sangat sensitif terhadap skala data.
            </Text>
            <Text as="p">
              Tanpa penskalaan, variabel dengan rentang nilai besar dapat mendominasi pelatihan dan membuat model sulit
              belajar secara optimal.
            </Text>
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
        <Card>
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
        </Card>
      </Block>
      <Block title="Deret waktu X dan Y" note="Nilai berskala. Warna menandai bagian dataset.">
        <Card>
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
        </Card>
      </Block>
    </>
  );
}

/* ---------- Model LSTM ---------- */

const FLOW = [
  ['Sekuens', '21 hari'],
  ['LSTM', '128 unit'],
  ['Dropout', '0,2'],
  ['Dense', '1 neuron'],
  ['Prediksi', 'Volatilitas t+1'],
];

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
      <PageHead title="Model LSTM">
        Long Short-Term Memory (LSTM) mempelajari pola temporal dari log return dan volatilitas 21 hari terakhir untuk
        memprediksi volatilitas hari berikutnya. Dari 21 return pembentuk volatilitas besok, 20 sudah diketahui hari ini.
        Model memprediksi koreksi terhadap simpangan baku 20 return itu.
      </PageHead>
      <Block title="Alur model">
        <ol className="flow">
          {FLOW.map(([name, value]) => (
            <li key={name}>
              <Text weight="semibold">{name}</Text>
              <Text color="secondary">{value}</Text>
              <ArrowRight className="flow-arrow" aria-hidden />
            </li>
          ))}
        </ol>
        <MetadataList columns={3}>
          <MetadataListItem label="Fitur masukan 1">{SYMBOL.X_lr} (log return dan besarnya)</MetadataListItem>
          <MetadataListItem label="Fitur masukan 2">{SYMBOL.X_stdt} (volatilitas t)</MetadataListItem>
          <MetadataListItem label="Target">{SYMBOL.Y} (volatilitas t+1)</MetadataListItem>
        </MetadataList>
      </Block>
      <Block title="Arsitektur dan konfigurasi">
        <Card>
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
        </Card>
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
            <LineChart epochs={epochs} series={loss} fmt={n4} height={300} zero label="Loss pelatihan dan validasi per epoch" />
          </ChartPanel>
          <ChartPanel
            title="Aktual dan prediksi pada data uji"
            note={
              <>
                Volatilitas berskala pada {f0(report.sequences.test)} sekuens uji. MAE <b>{f4(report.mae)}</b>, RMSE{' '}
                <b>{f4(report.rmse)}</b>, dalam satuan skala 0 sampai 1.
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

export function Forecasting({ live }: { live: Live }) {
  const vol = live.market?.volatility;
  const [picked, setPicked] = useState<Range | null>(null);
  const layers = useMemo(() => (vol ? strata(vol.percentiles) : []), [vol]);
  if (!vol)
    return (
      <>
        <Verdict live={live} window={42} height={300} />
        {!live.error && <Pending title="Riwayat volatilitas" height={360} />}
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
      <Verdict live={live} window={42} height={300} />
      <Block title="Klasifikasi risiko" note="Prediksi t+1 dibandingkan dengan persentil volatilitas PTRO sejak 2015.">
        <Card>
          <Table
            data={layers.map((l) => ({ ...l, id: l.risk }))}
            idKey="id"
            columns={[
              {
                key: 'risk',
                header: 'Kelas',
                renderCell: (l) => (
                  <span className="risk-cell">
                    <span className={`swatch swatch-${l.risk}`} />
                    <RiskIcon risk={l.risk} />
                    <Text weight="semibold">{RISK[l.risk].name}</Text>
                    {live.forecast?.risk === l.risk && <Badge variant="neutral" label="Prediksi t+1" />}
                  </span>
                ),
              },
              { key: 'range', header: 'Volatilitas', align: 'end' },
              { key: 'note', header: 'Arti', renderCell: (l) => RISK[l.risk].note },
            ]}
          />
        </Card>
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
        <Card>
          <DensityChart kde={vol.kde} percentiles={vol.percentiles} layers={layers} label="Sebaran volatilitas 21 hari per kelas risiko" />
        </Card>
      </Block>
    </>
  );
}
