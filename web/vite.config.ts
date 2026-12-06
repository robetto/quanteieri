import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In sviluppo le chiamate a /api vanno all'API locale (cartella ../api).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
})
