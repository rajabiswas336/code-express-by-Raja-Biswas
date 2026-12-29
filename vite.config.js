import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  base: './', // works at a domain root or inside any folder
  server: { port: 5180, strictPort: true },
})
