import { defineConfig } from '@rsbuild/core';
import { ModuleFederationPlugin } from '@module-federation/enhanced/rspack';

export default defineConfig({
  html: { title: 'Remote 2' },
  output: { assetPrefix: 'auto' },
  server: {
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  tools: {
    rspack: {
      output: {
        uniqueName: 'remote2',
        publicPath: 'auto',
        chunkLoadingGlobal: 'webpackChunk_remote2',
      },
      define: {
        __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
      },
      plugins: [
        new ModuleFederationPlugin({
          name: 'remote2',
          library: { type: 'global', name: 'remote2' },
          filename: 'remote2.js',
          exposes: {
            './Widget': './src/Widget.js',
          },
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
