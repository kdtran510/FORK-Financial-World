import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const fredProxy = {
  '/api/fred': {
    target: 'https://fred.stlouisfed.org',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/fred/, '/graph/fredgraph.csv'),
  },
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { proxy: fredProxy },
  preview: { proxy: fredProxy },
})
