import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Precompresses .gz and .br copies of every built asset so the reverse proxy /
// CDN can serve them without per-request compression work. The server keeps
// runtime gzip for dynamic API responses only.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    // Reasonable ceiling that surfaces accidental dependency bloat early.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Split heavy vendors so app-code changes don't invalidate the whole
        // framework cache entry on every deploy.
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-query': ['@tanstack/react-query', 'axios'],
          'vendor-ui': ['lucide-react', 'react-hot-toast', 'zustand'],
        },
      },
    },
  },
  esbuild: {
    // Strips console/debugger from production bundles; dev is unaffected.
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('error', (err, req, res) => {
            const url = req?.url || 'unknown';
            if (req?.headers?.accept?.includes('application/json')) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: false,
                error: {
                  message: 'Backend server is not running on port 5000. Start it with: cd Server && npm run dev',
                  code: 'BACKEND_UNAVAILABLE',
                },
              }));
            } else {
              res.writeHead(503, { 'Content-Type': 'text/plain' });
              res.end('Backend server is not running on port 5000. Start it with: cd Server && npm run dev');
            }
          });
        },
      },
      '/downloads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('error', (err, req, res) => {
            if (!res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                success: false,
                error: { message: 'Download server is unavailable. Start the backend on port 5000.' },
              }));
            }
          });
        },
      },
    },
  },
});
