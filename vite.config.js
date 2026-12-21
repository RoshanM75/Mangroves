import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  plugins: [react()],
  base: './',
  server: {
    host: true,
    port: 3000,
    allowedHosts:
      process.env.CODESPACE_NAME && process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
        ? [`${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`]
        : [],
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    license: { fileName: 'third-party-licenses.md' },
    // Rapier embeds its WASM payload in the compat module.
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@dimforge/')) return 'rapier'
          if (id.includes('node_modules/three/build')) return 'three'
        },
      },
    },
  },
})
