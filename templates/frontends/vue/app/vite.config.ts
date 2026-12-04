import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

// During development, /api/* is proxied to the Spring Boot backend so the
// frontend can always call relative URLs (see docs/architecture.md).
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
