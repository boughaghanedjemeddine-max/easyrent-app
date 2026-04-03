/**
 * EasyRent — Web Demo Build Configuration
 * =============================================
 * Builds the app as a static SPA (no Electron).
 * Output → dist-demo/  (ready for Netlify, Vercel, GitHub Pages, etc.)
 *
 * Usage:  npx vite build --config vite.demo.config.ts
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().split('T')[0]),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  base: './',
  build: {
    outDir: 'dist-demo',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
  },
})
