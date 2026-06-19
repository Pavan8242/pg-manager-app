import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    hmr: {
      clientPort: 5173,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      // firebase/messaging is a peer dep of @capacitor-firebase/messaging.
      // It is only used on the native Android side; the web bundle never
      // reaches that code path, so we mark it as external to silence the
      // "not exported" build error.
      external: ['firebase/messaging', 'firebase/app'],
    },
  },
  publicDir: 'public',
  optimizeDeps: {
    exclude: ['@capacitor-firebase/messaging'],
  },
});
