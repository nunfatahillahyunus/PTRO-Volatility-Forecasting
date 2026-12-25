import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

const sans = 'Sofia Sans Variable';

/** Papan hijau Petrosea di atas putih. Hanya mode terang. */
export const theme = defineTheme({
  name: 'ptro',
  extends: neutralTheme,
  typography: {
    body: { family: sans, fallbacks: 'system-ui, sans-serif' },
    heading: { family: sans, fallbacks: 'system-ui, sans-serif' },
  },
  radius: { base: 3, multiplier: 1 },
  tokens: {
    '--color-accent': '#0A5D46',
    '--color-text-accent': '#0A5D46',
    '--color-icon-accent': '#0A5D46',
    '--color-on-accent': '#FFFFFF',
    '--color-accent-muted': '#0A5D461A',
    '--color-background-body': '#FFFFFF',
    '--color-background-surface': '#FFFFFF',
    '--color-background-card': '#FFFFFF',
    '--color-background-muted': '#E3F3EA',
    '--color-text-primary': '#062E23',
    '--color-text-secondary': '#3D6456',
    '--color-border': '#062E2333',
    '--color-border-emphasized': '#062E2359',
    '--color-skeleton': '#CFE3D8',
  },
});
