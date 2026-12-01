import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the build stays in ./dist; for the site it is pointed at the /shatter/ folder.
export default defineConfig({
  base: process.env.SH_BASE ?? '/shatter/',
  plugins: [react()],
  build: {
    outDir: process.env.SH_OUT ?? 'dist',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
