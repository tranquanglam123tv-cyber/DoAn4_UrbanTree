import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-leaflet': ['leaflet'],
            'vendor-xlsx': ['xlsx'],
            'vendor-animation': ['gsap', 'lenis', 'motion'],
            'vendor-icons': ['lucide-react'],
            'vendor-qr': ['qrcode', 'jsqr'],
          },
        },
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      proxy: {
        '/api': {
          target: 'http://localhost:5001',
          changeOrigin: true
        },
        '/citizen': {
          target: 'http://localhost:5001',
          changeOrigin: true
        },
        '/admin': {
          target: 'http://localhost:5001',
          changeOrigin: true
        },
        '/verifier': {
          target: 'http://localhost:5001',
          changeOrigin: true
        }
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : { ignored: ['**/tailieu/**', '**/backend/**'] },
    },
  };
});
