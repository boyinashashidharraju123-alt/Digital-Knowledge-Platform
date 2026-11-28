import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const apiTarget = globalThis.process?.env?.VITE_API_TARGET || 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': {
        target: apiTarget,
        changeOrigin: true
      },
      '/api': {
        target: apiTarget,
        changeOrigin: true
      }
    }
  }
})
