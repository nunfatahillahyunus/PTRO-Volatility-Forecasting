import { bisector, extent } from 'd3-array';
import { scaleLinear, scaleUtc } from 'd3-scale';
import { area, line } from 'd3-shape';
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

import type { Curve, Percentile } from './bridge';
import { day, f4, fDate, RISK, type Stratum } from './format';

export type Series = { name: string; color: string; values: (number | null)[]; thin?: boolean };
type Marker = { value: number; name: string; from: number };

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Kotak plot: ukuran, hover, dan keyboard yang sama untuk semua grafik. */
function Plot({
  height,
  label,
  count,
  xs,
  readout,
  children,
}: {
  height: number;
  label: string;
  count: number;
  xs: (i: number) => number;
  readout: (i: number) => ReactNode;
  children: (hover: number | null) => ReactNode;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const active = hover === null || count === 0 ? null : Math.min(hover, count - 1);
  const svg = useRef<SVGSVGElement>(null);
  const width = svg.current?.clientWidth ?? 0;

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let lo = 0;
    let hi = count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((xs(mid) + xs(mid + 1)) / 2 < px) lo = mid + 1;
      else hi = mid;
    }
    setHover(lo);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -20, PageDown: 20 }[e.key];
    if (e.key === 'Escape') return setHover(null);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : step && (active ?? count - 1) + step;
    if (typeof next !== 'number') return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(count - 1, next)));
  };

  const x = active === null ? 0 : xs(active);
  return (
    <div className="plot">
      <svg
        ref={svg}
        width="100%"
        height={height}
        role="group"
        aria-roledescription="grafik"
        aria-label={`${label}. Gunakan panah kiri dan kanan untuk membaca nilai.`}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={onKey}
      >
        {children(active)}
      </svg>
      <div className="readout-live" aria-live="polite">
        {active !== null && (
          <div className="readout" style={x > width / 2 ? { right: width - x + 12 } : { left: x + 12 }}>
            {readout(active)}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReadoutRow({ color, name, value }: { color?: string; name: string; value: string }) {
  return (
    <div className="readout-row">
      {color && <span className="key" style={{ background: color }} />}
      <span>{name}</span>
      <b>{value}</b>
    </div>
  );
}

function YAxis({ y, ticks, left, right, fmt }: { y: (v: number) => number; ticks: number[]; left: number; right: number; fmt: (v: number) => string }) {
  return (
    <g className="axis">
      {ticks.map((t) => (
        <g key={t} transform={`translate(0 ${y(t)})`}>
          <line x1={left} x2={right} />
          <text x={left - 8} dy="0.32em" textAnchor="end">
            {fmt(t)}
          </text>
        </g>
      ))}
    </g>
  );
}

const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFmt = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const yearFmt = new Intl.DateTimeFormat('id-ID', { year: 'numeric', timeZone: 'UTC' });

export function LineChart({
  dates,
  epochs,
  series,
  fmt,
  height = 320,
  label,
  layers,
  marker,
  zero,
}: {
  /** Sumbu x: tanggal ISO, atau nomor epoch. */
  dates?: string[];
  epochs?: number[];
  series: Series[];
  fmt: (v: number) => string;
  height?: number;
  label: string;
  /** Lapisan risiko di belakang garis. */
  layers?: Stratum[];
  /** Prediksi t+1, digambar satu langkah setelah titik terakhir. */
  marker?: Marker;
  zero?: boolean;
}) {
  const [ref, width] = useWidth();
  const clip = useId();
  const compact = width < 560;
  const m = { top: 12, right: layers && !compact ? 148 : 12, bottom: 28, left: 60 };
  const right = width - m.right;
  const bottom = height - m.bottom;

  const pts = useMemo<(Date | number)[]>(() => (dates ? dates.map(day) : epochs!), [dates, epochs]);
  const last = pts.length - 1;

  if (!width || !pts.length) return <div ref={ref} style={{ height }} />;

  const span = +pts[last] - +pts[0];
  // Ruang untuk t+1 di kanan titik terakhir, agar tetap terlihat pada rentang panjang.
  const gap = marker ? Math.max(span * 0.045, 1) : 0;
  const domain: [number, number] = [+pts[0], +pts[last] + gap * 1.6];
  const range = [m.left, right];
  const x = dates ? scaleUtc(domain, range) : scaleLinear(domain, range);

  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  if (marker) all.push(marker.value);
  const [lo, hi] = extent(all) as [number, number];
  const y = scaleLinear()
    .domain([zero ? Math.min(0, lo) : layers ? Math.max(0, lo - (hi - lo) * 0.06) : lo - (hi - lo) * 0.06, hi + (hi - lo) * 0.08])
    .nice(5)
    .range([bottom, m.top]);
  const [y0, y1] = y.domain();

  const px = (i: number) => x(pts[i]);
  const days = span / 864e5;
  const tickFmt = days > 3 * 365 ? yearFmt : days > 120 ? monthFmt : dayFmt;
  const shown = (x.ticks(compact ? 4 : Math.max(3, Math.floor((right - m.left) / 110))) as (Date | number)[]).filter(
    (t) => +t <= +pts[last] && x(t) < width - 28,
  );
  // Lewati label bila jaraknya kurang dari 72px.
  const every = shown.length > 1 ? Math.ceil(72 / (x(shown[1]) - x(shown[0]))) : 1;
  const xt = shown.filter((_, i) => i % every === 0);
  const path = line<number | null>()
    .defined((v) => v !== null)
    .x((_, i) => px(i))
    .y((v) => y(v!));

  return (
    <div ref={ref}>
      <Plot
        height={height}
        label={label}
        count={pts.length}
        xs={px}
        readout={(i) => (
          <>
            <div className="readout-head">{dates ? fDate(dates[i]) : `Epoch ${epochs![i]}`}</div>
            {series.map(
              (s) => s.values[i] !== null && <ReadoutRow key={s.name} color={s.color} name={s.name} value={fmt(s.values[i]!)} />,
            )}
          </>
        )}
      >
        {(hover) => (
          <>
            <clipPath id={clip}>
              <rect x={m.left} y={m.top} width={right - m.left} height={bottom - m.top} />
            </clipPath>
            {layers?.map((l) => {
              const top = y(Math.min(l.to, y1));
              const base = y(Math.max(l.from, y0));
              if (base - top <= 0) return null;
              const mid = (top + base) / 2;
              return (
                <g key={l.risk} className={`layer layer-${l.risk}`}>
                  <rect x={m.left} y={top} width={right - m.left} height={base - top} />
                  {!compact && <rect className="layer-tab" x={right + 4} y={top + 1} width={width - right - 4} height={Math.max(0, base - top - 2)} rx={3} />}
                  {!compact && base - top > 34 && (
                    <text x={right + 14} y={mid}>
                      <tspan className="layer-name" x={right + 14} dy="-0.25em">
                        {RISK[l.risk].name}
                      </tspan>
                      <tspan x={right + 14} dy="1.35em">
                        {l.range}
                      </tspan>
                    </text>
                  )}
                  {!compact && base - top <= 34 && base - top > 14 && (
                    <text className="layer-name" x={right + 14} y={mid} dy="0.34em">
                      {RISK[l.risk].name}
                    </text>
                  )}
                </g>
              );
            })}
            <YAxis y={y} ticks={y.ticks(5)} left={m.left} right={right} fmt={fmt} />
            <g className="axis">
              {xt.map((t) => (
                <text key={+t} x={x(t)} y={bottom + 18} textAnchor="middle">
                  {dates ? tickFmt.format(t as Date) : t.toString()}
                </text>
              ))}
            </g>
            <g clipPath={`url(#${CSS.escape(clip)})`}>
              {series.map((s) => (
                <path key={s.name} className={s.thin ? 'line line-thin' : 'line'} d={path(s.values) ?? ''} stroke={s.color} />
              ))}
            </g>
            {hover !== null && (
              <g className="crosshair">
                <line x1={px(hover)} x2={px(hover)} y1={m.top} y2={bottom} />
                {series.map(
                  (s) =>
                    s.values[hover] !== null && (
                      <circle key={s.name} cx={px(hover)} cy={y(s.values[hover]!)} r={4} fill={s.color} />
                    ),
                )}
              </g>
            )}
            {marker && (
              <g className="forecast">
                <line x1={px(last)} y1={y(marker.from)} x2={x(+pts[last] + gap)} y2={y(marker.value)} />
                <circle cx={x(+pts[last] + gap)} cy={y(marker.value)} r={7} />
                <text x={Math.min(x(+pts[last] + gap) + 7, right)} y={y(marker.value) + 24} textAnchor="end">
                  {marker.name}
                </text>
              </g>
            )}
          </>
        )}
      </Plot>
      {compact && layers && (
        <ul className="legend legend-layers">
          {layers.map((l) => (
            <li key={l.risk}>
              <span className={`swatch swatch-${l.risk}`} />
              {RISK[l.risk].name} {l.range}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Histogram kepadatan dengan kurva KDE. */
export function Histogram({ edges, density, kde, label, height = 300 }: { edges: number[]; density: number[]; kde: Curve; label: string; height?: number }) {
  const [ref, width] = useWidth();
  if (!width) return <div ref={ref} style={{ height }} />;
  const m = { top: 12, right: 12, bottom: 28, left: 48 };
  const x = scaleLinear().domain([edges[0], edges[edges.length - 1]]).range([m.left, width - m.right]);
  const y = scaleLinear()
    .domain([0, Math.max(...density, ...kde.y)])
    .nice(5)
    .range([height - m.bottom, m.top]);
  const curve = line<number>().x((_, i) => x(kde.x[i])).y((v) => y(v));
  const nice = (v: number) => v.toLocaleString('id-ID');
  return (
    <div ref={ref}>
      <Plot
        height={height}
        label={label}
        count={density.length}
        xs={(i) => x((edges[i] + edges[i + 1]) / 2)}
        readout={(i) => (
          <>
            <div className="readout-head">
              {f4(edges[i])} sampai {f4(edges[i + 1])}
            </div>
            <ReadoutRow name="Kepadatan" value={density[i].toLocaleString('id-ID', { maximumFractionDigits: 2 })} />
          </>
        )}
      >
        {(hover) => (
          <>
            <YAxis y={y} ticks={y.ticks(5)} left={m.left} right={width - m.right} fmt={nice} />
            <g className="axis">
              {x.ticks(Math.max(3, Math.floor(width / 110))).map((t) => (
                <text key={t} x={x(t)} y={height - 10} textAnchor="middle">
                  {nice(t)}
                </text>
              ))}
            </g>
            {density.map((d, i) => (
              <rect
                key={i}
                className={hover === i ? 'bar bar-on' : 'bar'}
                x={x(edges[i]) + 0.75}
                width={Math.max(1, x(edges[i + 1]) - x(edges[i]) - 1.5)}
                y={y(d)}
                height={y(0) - y(d)}
              />
            ))}
            <path className="line" stroke="var(--series-2)" d={curve(kde.y) ?? ''} />
          </>
        )}
      </Plot>
    </div>
  );
}

const nearest = bisector((d: number) => d).center;

/** Sebaran volatilitas: area di bawah kurva diwarnai per lapisan risiko. */
export function DensityChart({ kde, percentiles, layers, label, height = 340 }: { kde: Curve; percentiles: Percentile[]; layers: Stratum[]; label: string; height?: number }) {
  const [ref, width] = useWidth();
  if (!width) return <div ref={ref} style={{ height }} />;
  const m = { top: 30, right: 16, bottom: 28, left: 40 };
  const [x0, x1] = [kde.x[0], kde.x[kde.x.length - 1]];
  const x = scaleLinear().domain([x0, x1]).range([m.left, width - m.right]);
  const y = scaleLinear().domain([0, Math.max(...kde.y)]).nice(5).range([height - m.bottom, m.top]);
  const curve = line<number>().x((_, i) => x(kde.x[i])).y((v) => y(v));
  const fill = area<number>().x((i) => x(kde.x[i])).y0(y(0)).y1((i) => y(kde.y[i]));
  const index = kde.x.map((_, i) => i);
  return (
    <div ref={ref}>
      <Plot
        height={height}
        label={label}
        count={kde.x.length}
        xs={(i) => x(kde.x[i])}
        readout={(i) => {
          const at = layers.find((l) => kde.x[i] >= l.from)!;
          return (
            <>
              <div className="readout-head">{RISK[at.risk].name}</div>
              <ReadoutRow name="Volatilitas" value={f4(kde.x[i])} />
              <ReadoutRow name="Kepadatan" value={kde.y[i].toLocaleString('id-ID', { maximumFractionDigits: 1 })} />
            </>
          );
        }}
      >
        {(hover) => (
          <>
            <YAxis y={y} ticks={y.ticks(4)} left={m.left} right={width - m.right} fmt={(v) => v.toLocaleString('id-ID')} />
            {layers.map((l) => {
              const a = Math.max(0, nearest(kde.x, Math.max(l.from, x0)));
              const b = nearest(kde.x, Math.min(l.to, x1));
              return (
                <g key={l.risk} className={`layer layer-${l.risk}`}>
                  <path d={fill(index.slice(a, b + 1)) ?? ''} />
                </g>
              );
            })}
            <path className="line" stroke="var(--series-1)" d={curve(kde.y) ?? ''} />
            <g className="axis">
              {x.ticks(Math.max(3, Math.floor(width / 110))).map((t) => (
                <text key={t} x={x(t)} y={height - 10} textAnchor="middle">
                  {t.toLocaleString('id-ID')}
                </text>
              ))}
            </g>
            <g className="percentile">
              {percentiles.map((p) => (
                <g key={p.p} transform={`translate(${x(p.value)} 0)`}>
                  <line y1={y(0)} y2={y(p.density)} />
                  <circle cy={y(p.density)} r={4} />
                  <text x={p.p < 50 ? -8 : 8} y={y(p.density) - 6} textAnchor={p.p < 50 ? 'end' : 'start'}>
                    P{p.p}
                  </text>
                </g>
              ))}
            </g>
            {hover !== null && (
              <g className="crosshair">
                <line x1={x(kde.x[hover])} x2={x(kde.x[hover])} y1={m.top} y2={y(0)} />
              </g>
            )}
          </>
        )}
      </Plot>
    </div>
  );
}
