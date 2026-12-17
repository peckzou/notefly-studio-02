import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Restrict the development and preview servers to the configured hostname.
export default defineConfig(({ mode }) => {
  const host = loadEnv(mode, '.', 'NOTEFLY_').NOTEFLY_HOST
  const allowedHosts = host ? [host] : []
  return {
    plugins: [react()],
    server: {allowedHosts},
    preview: {allowedHosts},
  }
})
