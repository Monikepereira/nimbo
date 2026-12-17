/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // caminhos relativos: funciona no GitHub Pages em qualquer subpasta
  base: './',
  plugins: [react(), tailwindcss()],
  // porta fixa só deste app (Finance Tracker usa 5173, Our Tree usa 5180)
  server: { port: 5185, strictPort: true, allowedHosts: ['.local'] },
  preview: { port: 5185, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
