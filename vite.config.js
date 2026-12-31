import { defineConfig } from 'vite';

export default defineConfig({
  base: '/holographic-book-3d/',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
