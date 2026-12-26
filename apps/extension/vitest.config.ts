import { defineConfig } from 'vitest/config';




const root = `${import.meta.dirname}/`;

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${root}` },
      { find: /^~\//, replacement: `${root}` },
    ],
  },
  test: {

    dir: './__tests__',
    environment: 'jsdom',
  },
});
