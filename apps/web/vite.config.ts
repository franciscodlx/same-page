import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { port: 7361, host: true, proxy: { '/api': 'http://localhost:7360' } },
  // Fonts stay as files: the page's CSP does not allow data: fonts beyond Helmet's defaults.
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
