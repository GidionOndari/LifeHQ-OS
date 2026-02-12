import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

const buildInfo = {
  version: process.env.npm_package_version,
  buildId: execSync('git rev-parse --short HEAD').toString().trim(),
  timestamp: new Date().toISOString()
};

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'service-worker.ts',
      manifest: false,
      injectManifest: {
        injectionPoint: undefined,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      },
      devOptions: {
        enabled: true,
        type: 'module'
      }
    })
  ],
  define: {
    BUILD_INFO: JSON.stringify(buildInfo)
  }
});
