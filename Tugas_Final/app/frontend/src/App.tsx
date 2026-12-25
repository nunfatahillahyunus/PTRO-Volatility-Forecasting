import { AppShell } from '@astryxdesign/core/AppShell';
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Text } from '@astryxdesign/core/Text';
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { Database, House, MagnifyingGlass, TrendUp, TreeStructure, type Icon } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';

import { useLive, usePage, useReport, type Page } from './bridge';
import { Landing, visit } from './Landing';
import { Eda, Forecasting, Lstm, StockData } from './pages';
import petrosea from './petrosea.png';
import vinix from './vinix7.png';

const NAV: { page: Page; name: string; icon: Icon }[] = [
  { page: '', name: 'Ringkasan', icon: House },
  { page: 'Forecasting', name: 'Prakiraan', icon: TrendUp },
  { page: 'Stock_Data', name: 'Data saham', icon: Database },
  { page: 'EDA', name: 'EDA', icon: MagnifyingGlass },
  { page: 'LSTM', name: 'Model LSTM', icon: TreeStructure },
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

  const nav = (
    <SideNav
      header={<img className="brand" src={petrosea} alt="Petrosea" width={798} height={140} />}
      footer={
        <div className="rail-foot">
          <img src={vinix} alt="Vinix7" width={579} height={160} />
          <Text type="supporting">Tugas Final, Kelompok 4</Text>
        </div>
      }
    >
      <SideNavSection title="Halaman" isHeaderHidden>
        {NAV.map(({ page: p, name, icon: Glyph }) => (
          <SideNavItem
            key={p}
            label={name}
            icon={<Glyph size={20} />}
            selectedIcon={<Glyph size={20} weight="fill" />}
            isSelected={p === page}
            {...visit(p, go)}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );

  const credit = (
    <Text type="supporting" color="secondary">
      Kelompok 4 | PTRO Volatility Forecasting using LSTM. Data: Yahoo Finance.
    </Text>
  );

  if (page === '')
    return (
      <AppShell
        key="landing"
        variant="wash"
        height="auto"
        topNav={
          <TopNav
            label="Navigasi utama"
            heading={<img className="brand" src={petrosea} alt="Petrosea" width={798} height={140} />}
            startContent={NAV.slice(1).map((n) => (
              <TopNavItem key={n.page} label={n.name} {...visit(n.page, go)} />
            ))}
          />
        }
      >
        <div ref={top} tabIndex={-1} className="landing">
          <Landing live={live} report={report} go={go} />
          <footer className="wrap landing-foot">
            <img src={vinix} alt="Vinix7" width={579} height={160} />
            {credit}
            <Text type="supporting" color="secondary">
              Foto: PT Petrosea Tbk (petrosea.com).
            </Text>
          </footer>
        </div>
      </AppShell>
    );

  return (
    <AppShell key="app" variant="wash" sideNav={nav}>
      <div className="page" ref={top} tabIndex={-1} key={page}>
        {page === 'Stock_Data' && <StockData live={live} />}
        {page === 'EDA' && <Eda report={report} />}
        {page === 'LSTM' && <Lstm report={report} />}
        {page === 'Forecasting' && <Forecasting live={live} />}
        <footer className="page-foot">
          {credit}
        </footer>
      </div>
    </AppShell>
  );
}
