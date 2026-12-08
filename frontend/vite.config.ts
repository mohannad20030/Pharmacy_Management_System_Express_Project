import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API only allows the origin http://localhost:5173 (see src.ts CORS settings),
// so the dev server is pinned to that host and port.
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks: they change rarely, so browsers keep them cached across releases.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\/](react|react-dom|scheduler)[\/]/, priority: 30 },
            { name: 'router', test: /node_modules[\/]react-router[\/]/, priority: 20 },
            { name: 'data', test: /node_modules[\/]@tanstack[\/]/, priority: 20 },
            { name: 'forms', test: /node_modules[\/](zod|react-hook-form|@hookform)[\/]/, priority: 20 },
            { name: 'icons', test: /node_modules[\/]lucide-react[\/]/, priority: 10 },
          ],
        },
      },
    },
  },
});
