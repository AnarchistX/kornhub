import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the build stays in ./dist; at launch it is pointed at the site's /derby-dash/ folder.
export default defineConfig({
  base: '/derby-dash/',
  plugins: [react()],
  build: {
    outDir: process.env.DD_OUT ?? 'dist',
    emptyOutDir: true,
    target: ['es2020', 'safari14'],
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
