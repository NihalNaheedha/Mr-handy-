import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// While developing, the browser talks to Vite (port 5173) and Vite passes
// /api and /uploads on to the backend (port 5000). No CORS setup is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
})
