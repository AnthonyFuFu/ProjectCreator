import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// During development, /api/* is proxied to the Spring Boot backend so the
// frontend can always call relative URLs (see docs/architecture.md).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
