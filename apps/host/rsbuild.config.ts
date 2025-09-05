import { defineConfig } from '@rsbuild/core';

export default defineConfig({
  html: {
    title: 'Host App',
  },
  tools: {
    rspack: {
      // Do not attach federation plugin on host; we use @module-federation/runtime at runtime
      plugins: [],
    },
  },
});
