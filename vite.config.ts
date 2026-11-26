import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 8081,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 8081,
  },
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: {
          dictionary: ['./src/data/dictionary.ts', './src/data/rootPool.ts'],
        },
      },
    },
  },
});
