import { Button } from '@astryxdesign/core/Button';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ChartLine, Table as TableIcon } from '@phosphor-icons/react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import type { Risk } from './bridge';
import { fDate } from './format';
import type { Series } from './charts';

/** Angka di keping papan; kosong selama data belum datang, lalu berputar sekali. */
export function Digits({ value, blank = 6, risk }: { value?: string; blank?: number; risk?: Risk }) {
  return (
    <p className="digits">
      <span className="sr">{value}</span>
      {[...(value ?? ' '.repeat(blank))].map((d, i) => (
        <span
          key={`${i}${d}`}
          aria-hidden
          className={['flap', risk && `flap-${risk}`, (d === ',' || d === '.') && 'flap-point'].filter(Boolean).join(' ')}
          style={{ '--turn': i * 2 } as CSSProperties}
        >
          {d}
        </span>
      ))}
    </p>
  );
}

/** Kepala halaman: judul dalam keping, penjelasan, dan satu bacaan utama di kanan. */
export function Band({
  title,
  children,
  readout,
}: {
  title: string;
  children: ReactNode;
  readout: { name: string; value?: string; blank?: number; risk?: Risk; note?: ReactNode };
}) {
  return (
    <header className="band">
      <div className="band-say">
        <h1>
          <span className="sr">{title}</span>
          {title.split(' ').map((word) => (
            <span key={word} aria-hidden className="word">
              {[...word.toUpperCase()].map((ch, i) => (
                <span key={i} className="flap">
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h1>
        {children}
      </div>
      <div className="readout-main" aria-live="polite">
        <p className="readout-name">{readout.name}</p>
        <Digits value={readout.value} blank={readout.blank} risk={readout.risk} />
        <p>{readout.note}</p>
      </div>
    </header>
  );
}

export function Block({ title, note, busy, children }: { title: string; note?: ReactNode; busy?: boolean; children: ReactNode }) {
  return (
    <section className="block" aria-busy={busy}>
      <div className="block-head">
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      <div className="block-main">{children}</div>
    </section>
  );
}

export function Legend({ series }: { series: Pick<Series, 'name' | 'color'>[] }) {
  return (
    <ul className="legend">
      {series.map((s) => (
        <li key={s.name}>
          <span className="key" style={{ background: s.color }} />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

const ROWS = 20;
type Row = { x: string } & Record<string, string>;

/** Panel grafik dengan tampilan tabel sebagai alternatif yang bisa dibaca. */
export function ChartPanel({
  title,
  note,
  series,
  labels,
  fmt,
  head = 'Tanggal',
  controls,
  children,
}: {
  title: string;
  note?: ReactNode;
  series: Series[];
  labels: string[];
  fmt: (v: number) => string;
  head?: string;
  controls?: ReactNode;
  children: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  const from = Math.max(0, labels.length - ROWS);
  const rows: Row[] = asTable
    ? labels
        .slice(from)
        .map((l, i) => ({
          x: head === 'Tanggal' ? fDate(l) : l,
          ...Object.fromEntries(series.map((s) => [s.name, s.values[from + i] == null ? '–' : fmt(s.values[from + i]!)])),
        }))
        .reverse()
    : [];
  return (
    <Block title={title} note={note}>
      <div className="tools">
        <Legend series={series} />
        <div className="controls">
          {controls}
          <Button
            label={asTable ? 'Lihat grafik' : 'Lihat tabel'}
            variant="ghost"
            size="sm"
            icon={asTable ? <ChartLine /> : <TableIcon />}
            onClick={() => setAsTable(!asTable)}
          />
        </div>
      </div>
      {asTable ? (
        <>
          <Table
            data={rows}
            idKey="x"
            density="compact"
            columns={[{ key: 'x', header: head }, ...series.map((s) => ({ key: s.name, header: s.name, align: 'end' as const }))]}
          />
          <Text type="supporting" color="secondary" as="p">
            {Math.min(ROWS, labels.length)} baris terakhir dari {labels.length.toLocaleString('id-ID')} dalam rentang ini.
          </Text>
        </>
      ) : (
        children
      )}
    </Block>
  );
}

export function Pending({ height, title }: { height: number; title: string }) {
  return (
    <Block title={title} busy>
      <Skeleton height={height} />
    </Block>
  );
}
