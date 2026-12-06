import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // npm run share: 완성본을 4173에서 띄우고 cloudflared 임시 주소(*.trycloudflare.com)로 공유한다
  preview: { port: 4173, allowedHosts: ['.trycloudflare.com'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.ts'],
  },
} as never);
