import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Where the dev server sends /api and /uploads. Defaults to a local backend; set API_PROXY_TARGET
  // (e.g. https://api.bethechangeorga.com) to run only the frontend against an existing API.
  const target = loadEnv(mode, process.cwd(), '').API_PROXY_TARGET || 'http://127.0.0.1:5000'
  const proxy = { target, changeOrigin: true, secure: true }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': proxy,
        '/uploads': proxy,
      },
    },
  }
})
