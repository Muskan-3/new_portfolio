import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Preloads the Latin web fonts so text renders in its final face early. */
function preloadFonts(): Plugin {
  const wanted = /(sora|urbanist)-latin-wght-normal-[\w-]+\.woff2$/;
  let base = '/';
  return {
    name: 'preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(_html, ctx) {
      const files = Object.keys(ctx.bundle ?? {}).filter((file) =>
        wanted.test(file),
      );
      return files.map((file) => ({
        tag: 'link',
        attrs: {
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          href: `${base}${file}`,
          crossorigin: '',
        },
        injectTo: 'head' as const,
      }));
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadFonts()],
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
