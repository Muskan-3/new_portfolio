import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Three.js is lazy-loaded and the current vendor chunk is ~688 KB (177 KB gzip).
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three-vendor';
          if (id.includes('/node_modules/three-stdlib/'))
            return 'three-stdlib-vendor';
          if (id.includes('/node_modules/@react-three/fiber/'))
            return 'fiber-vendor';
          if (id.includes('/node_modules/@react-three/drei/'))
            return 'drei-vendor';
          if (
            id.includes('/node_modules/@react-three/postprocessing/') ||
            id.includes('/node_modules/postprocessing/')
          ) {
            return 'postprocessing-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
