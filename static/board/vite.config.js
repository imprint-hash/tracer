import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// `--mode mock` swaps the Forge bridge for sample data so the screen can be
// checked in a normal browser. The real build never includes that file.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '#bridge': fileURLToPath(new URL(mode === 'mock' ? './src/bridge.mock.js' : './src/bridge.js', import.meta.url)),
      '#core': fileURLToPath(new URL('../../src', import.meta.url)),
    },
  },
  build: { outDir: mode === 'mock' ? 'dist-mock' : 'dist', emptyOutDir: true },
  server: { fs: { allow: ['../..'] } },
}));
