import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
    host: true, // listen on all addresses so tunnels/other devices can reach it
    // Allow the dev server to be served through ngrok (and other tunnels).
    // `true` allows any host; or list specific domains instead for tighter control.
    allowedHosts: true,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
})
