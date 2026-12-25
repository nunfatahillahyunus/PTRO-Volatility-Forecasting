import { AppShell } from '@astryxdesign/core/AppShell';
import { Text } from '@astryxdesign/core/Text';
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { useEffect, useRef } from 'react';

import { useLive, usePage, useReport, type Page } from './bridge';
import { Landing, visit } from './Landing';
import { Eda, Forecasting, Lstm, StockData } from './pages';
import petrosea from './petrosea.png';
import vinix from './vinix7.png';

const NAV: { page: Page; name: string }[] = [
  { page: '', name: 'Ringkasan' },
  { page: 'Forecasting', name: 'Prakiraan' },
  { page: 'Stock_Data', name: 'Data saham' },
  { page: 'EDA', name: 'EDA' },
  { page: 'LSTM', name: 'Model LSTM' },
];

export function App() {
  const live = useLive();
  const report = useReport();
  const [page, go] = usePage();
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView();
  }, [page]);

  return (
    <AppShell
      variant="wash"
      topNav={
        <TopNav
          label="Navigasi utama"
          heading={
            <a className="brand-link" aria-label="Petrosea, ke Ringkasan" {...visit('', go)}>
              <img className="brand" src={petrosea} alt="" width={798} height={140} />
            </a>
          }
          startContent={NAV.map((n) => (
            <TopNavItem key={n.page} label={n.name} isSelected={n.page === page} {...visit(n.page, go)} />
          ))}
        />
      }
    >
      <div ref={top} tabIndex={-1} key={page} className={page === '' ? 'landing' : 'app'}>
        {page === '' && <Landing live={live} report={report} go={go} />}
        {page === 'Stock_Data' && <StockData live={live} />}
        {page === 'EDA' && <Eda report={report} />}
        {page === 'LSTM' && <Lstm report={report} />}
        {page === 'Forecasting' && <Forecasting live={live} />}
        <footer className="wrap foot">
          <img src={vinix} alt="Vinix7" width={579} height={160} />
          <Text type="supporting" color="secondary">
            Kelompok 4 | PTRO Volatility Forecasting using LSTM. Data: Yahoo Finance.
          </Text>
          {page === '' && (
            <Text type="supporting" color="secondary">
              Foto: PT Petrosea Tbk (petrosea.com).
            </Text>
          )}
        </footer>
      </div>
    </AppShell>
  );
}
