import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the build stays in ./dist; for the site it is pointed at the /kxrnage/ folder.
export default defineConfig({
  base: process.env.KX_BASE ?? '/kxrnage/',
  plugins: [react()],
  build: {
    outDir: process.env.KX_OUT ?? 'dist',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
  },
});
