import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relatif: Streamlit menyajikan dist/ di bawah /component/<nama>/.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
