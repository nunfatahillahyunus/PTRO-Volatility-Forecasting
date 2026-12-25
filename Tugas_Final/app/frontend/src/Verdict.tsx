import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { ArrowClockwise, Gauge, ShieldCheck, Warning, WarningOctagon } from '@phosphor-icons/react';
import { useMemo } from 'react';

import { retry, type Live, type Risk } from './bridge';
import { LineChart } from './charts';
import { f4, fDate, fPct, PLACE, RISK, strata } from './format';

const ICON = { low: ShieldCheck, medium: Gauge, high: Warning, extreme: WarningOctagon };

export function RiskIcon({ risk, size = 20 }: { risk: Risk; size?: number }) {
  const Glyph = ICON[risk];
  return <Glyph size={size} weight="fill" className={`risk-ink-${risk}`} aria-hidden />;
}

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

/** Putusan risiko dan bacaan volatilitas di atas lapisan risiko PTRO sendiri. */
export function Verdict({ live, window = 126, height = 380 }: { live: Live; window?: number; height?: number }) {
  const { market, forecast, error } = live;
  const vol = market?.volatility;
  const layers = useMemo(() => (vol ? strata(vol.percentiles) : undefined), [vol]);
  const recent = useMemo(
    () => vol && { dates: vol.dates.slice(-window), values: vol.values.slice(-window) },
    [vol, window],
  );
  // Di bawah 0,05% kedua angka tampil sama sampai empat desimal.
  const change =
    forecast &&
    (Math.abs(forecast.changePct) < 0.05
      ? 'hampir sama dengan'
      : `${forecast.changePct > 0 ? 'naik' : 'turun'} ${fPct(forecast.changePct)} dari`);

  return (
    <section className="verdict">
      <div className="verdict-text" aria-live="polite">
        {forecast ? (
          <div className="arrive">
            <Heading level={1} type="display-3">
              <span className="verdict-line">
                <RiskIcon risk={forecast.risk} size={34} />
                {RISK[forecast.risk].name} untuk hari bursa berikutnya
              </span>
            </Heading>
            <Text as="p" size="lg">
              LSTM memperkirakan volatilitas 21 hari PTRO sebesar <b>{f4(forecast.predicted)}</b>, {change}{' '}
              <b>{f4(forecast.latest)}</b> pada {fDate(forecast.date)}. Nilai ini berada {PLACE[forecast.risk]} dari
              riwayatnya sendiri sejak 2015. {RISK[forecast.risk].note}
            </Text>
          </div>
        ) : error ? (
          <>
            <Heading level={1} type="display-3">
              Prediksi volatilitas PTRO belum tersedia
            </Heading>
            <LoadError error={error} />
          </>
        ) : (
          <>
            <Heading level={1} type="display-3">
              {market ? 'Menghitung prediksi volatilitas PTRO' : 'Mengambil data PTRO dari Yahoo Finance'}
            </Heading>
            <div aria-hidden className="verdict-wait">
              <Skeleton height={18} />
              <Skeleton height={18} width="70%" index={1} />
            </div>
          </>
        )}
      </div>
      {!(error === 'market') && (
        <Card>
          {recent && layers ? (
            <>
              <LineChart
                dates={recent.dates}
                series={[{ name: 'Volatilitas 21 hari', color: 'var(--series-1)', values: recent.values }]}
                layers={layers}
                marker={
                  forecast
                    ? { value: forecast.predicted, from: forecast.latest, name: `t+1: ${f4(forecast.predicted)}` }
                    : undefined
                }
                fmt={f4}
                height={height}
                label="Volatilitas 21 hari PTRO di atas lapisan risiko, dengan prediksi t+1"
              />
              <Text as="p" type="supporting" color="secondary">
                Volatilitas 21 hari, {recent.dates.length} hari bursa terakhir. Batas lapisan adalah persentil P25, P75, dan
                P95 dari seluruh riwayat.
              </Text>
            </>
          ) : (
            <Skeleton height={height + 26} />
          )}
        </Card>
      )}
    </section>
  );
}
