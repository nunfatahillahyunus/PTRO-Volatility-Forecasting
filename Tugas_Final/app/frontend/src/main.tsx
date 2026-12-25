import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/sofia-sans';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './styles.css';
import './landing.css';

import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { Theme } from '@astryxdesign/core/theme';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { id } from './locale';
import { theme } from './theme';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <InternationalizationProvider locale="id-ID" messages={{ 'id-ID': id }}>
      <Theme theme={theme} mode="light">
        <App />
      </Theme>
    </InternationalizationProvider>
  </StrictMode>,
);
