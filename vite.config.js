import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/resume-matcher/' : '/',
  plugins: [react()],
  build: { target: 'es2022' }, // pdf.js uses top-level await
  optimizeDeps: { esbuildOptions: { target: 'es2022' }, exclude: ['@huggingface/transformers'] },
}));
