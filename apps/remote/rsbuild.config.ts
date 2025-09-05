import { defineConfig } from '@rsbuild/core';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';

export default defineConfig({
  html: {
    title: 'Remote App',
  },
  source: {
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  },
  // Ensure chunks requested by the remote container resolve against the remote origin
  // Public path must resolve to the remote origin so its async chunks
  // are requested from 3001, not inherited from the host (3000).
  output: {
    assetPrefix: 'auto',
  },
  server: {
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
  },
  tools: {
    rspack: {
      // Ensure remote has isolated runtime and correct publicPath at runtime
      output: {
        uniqueName: 'remote',
        publicPath: 'auto',
        chunkLoadingGlobal: 'webpackChunk_remote',
      },
      plugins: [
        new ModuleFederationPlugin({
          name: 'remote',
          // Ensure global script container name and stable filename
          library: { type: 'global', name: 'remote' },
          filename: 'remote.js',
          exposes: {
            './Widget': './src/Widget.js',
          },
          // Emit MF 2.0 manifest to be consumed by host
          manifest: {
            fileName: 'mf-manifest.json',
          },
          shared: {
            react: { singleton: true, requiredVersion: false, eager: true },
            'react-dom': { singleton: true, requiredVersion: false, eager: true },
            'react-dom/client': { singleton: true, requiredVersion: false, eager: true },
          },
        }),
      ],
    },
  },
});
