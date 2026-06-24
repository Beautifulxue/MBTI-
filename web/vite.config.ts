import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 与后端约定：dev 阶段 Vite 跑在 5173，由 Vite 代理 /api 到 FastAPI (8000)。
// build 阶段产物落到 web/dist/，由 FastAPI 静态托管。
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
