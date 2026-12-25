import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

const sans = 'Archivo Variable';

/** Hijau Petrosea di atas abu mineral. Hanya mode terang. */
export const theme = defineTheme({
  name: 'ptro',
  extends: neutralTheme,
  typography: {
    body: { family: sans, fallbacks: 'system-ui, sans-serif' },
    heading: { family: sans, fallbacks: 'system-ui, sans-serif' },
  },
  radius: { base: 3, multiplier: 1 },
  tokens: {
    '--color-accent': '#0B5D47',
    '--color-text-accent': '#0B5D47',
    '--color-icon-accent': '#0B5D47',
    '--color-on-accent': '#FFFFFF',
    '--color-accent-muted': '#0B5D471A',
    '--color-background-body': '#EDF1EF',
    '--color-background-surface': '#FFFFFF',
    '--color-background-card': '#FFFFFF',
    '--color-background-muted': '#E3E9E6',
    '--color-text-primary': '#13211C',
    '--color-text-secondary': '#4A5A54',
    '--color-border': '#13211C1F',
    '--color-border-emphasized': '#13211C40',
    '--color-skeleton': '#D3DCD8',
  },
});
