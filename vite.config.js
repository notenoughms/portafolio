import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// Dentro de Docker los cambios de archivo de un bind mount de Windows no
// llegan al contenedor, así que ahí hace falta polling. Fuera sería gastar CPU.
const usePolling = process.env.VITE_USE_POLLING === 'true'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: usePolling ? { usePolling: true, interval: 300 } : undefined,
  },
})
