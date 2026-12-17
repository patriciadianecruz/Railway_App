import { defineConfig } from 'vite';

export default defineConfig({
  root: './src',
  envDir: process.cwd(),
  build: {
    outDir: '../dist',
    minify: false,
    emptyOutDir: true,
  },
});
