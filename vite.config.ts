import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  envPrefix: ['VITE_', 'SANITY_STUDIO_'],
  resolve: {
    dedupe: ['react', 'react-dom', 'styled-components'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Split React core
          'react-vendor': ['react', 'react-dom'],
          'router': ['react-router-dom'],
          // Directus SDK
          'directus-sdk': ['@directus/sdk'],
        },
      },
    },
  },
})
