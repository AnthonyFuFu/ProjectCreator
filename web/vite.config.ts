import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The UI talks to the local generation service (server/, default 127.0.0.1:4000)
// through the dev-server proxy, so the browser only ever sees same-origin
// /api requests (including the SSE progress stream).
const API_TARGET = process.env.PROJECT_CREATOR_API ?? 'http://127.0.0.1:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
