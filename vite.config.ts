import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (
            id.includes('/react/') ||
            id.includes('\\react\\') ||
            id.includes('/react-dom/') ||
            id.includes('\\react-dom\\') ||
            id.includes('react-router')
          ) {
            return 'react-vendor'
          }
          if (id.includes('react-markdown') || id.includes('remark-') || id.includes('unified') || id.includes('micromark')) {
            return 'markdown-vendor'
          }
          if (id.includes('recharts')) {
            return 'charts-vendor'
          }
          return undefined
        },
      },
    },
  },
})
