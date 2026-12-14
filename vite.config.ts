import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/Portfolio/',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  preview: {
    allowedHosts: ['.ts.net'],
  },
  test: {
    css: {
      include: [/intro\.css/],
    },
  },
});
