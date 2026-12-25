import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { ChartLine, Table as TableIcon } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';

import { fDate } from './format';
import type { Series } from './charts';

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <Heading level={1}>{title}</Heading>
      {children && (
        <Text as="p" color="secondary">
          {children}
        </Text>
      )}
    </header>
  );
}

export function Block({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="block">
      <div className="block-head">
        <Heading level={2}>{title}</Heading>
        {note && (
          <Text as="p" color="secondary">
            {note}
          </Text>
        )}
      </div>
      {children}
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
    <section className="block">
      <div className="block-head block-head-split">
        <div>
          <Heading level={2}>{title}</Heading>
          {note && (
            <Text as="p" color="secondary">
              {note}
            </Text>
          )}
        </div>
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
      <Card>
        {series.length > 1 && <Legend series={series} />}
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
      </Card>
    </section>
  );
}

export function Pending({ height, title }: { height: number; title: string }) {
  return (
    <section className="block" aria-busy="true">
      <div className="block-head">
        <Heading level={2}>{title}</Heading>
      </div>
      <Card>
        <Skeleton height={height} />
      </Card>
    </section>
  );
}
