import { defineConfig } from 'vite';
import react from '@vitejs/react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    open: '/',
  },
});