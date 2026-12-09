import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    proxy: {
      '/api': loadEnv(mode, process.cwd(), '').VITE_DEV_API_TARGET || 'http://127.0.0.1:8000',
      '/sanctum': loadEnv(mode, process.cwd(), '').VITE_DEV_API_TARGET || 'http://127.0.0.1:8000',
    },
  },
}))
