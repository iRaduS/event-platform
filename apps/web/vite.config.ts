import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig } from 'vite';
import { vibePosts } from './vite/vibe-posts-plugin.ts';

const dataDir = fileURLToPath(new URL('../../data', import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    vibePosts(dataDir),
    // Serves the mock worker in `vite --mode mock` only; `apply: 'serve'` keeps it out of every build.
    { ...msw({ mode: 'worker-only' }), apply: 'serve' },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@data': dataDir,
    },
  },
  server: {
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:3000', changeOrigin: true },
    },
  },
});
