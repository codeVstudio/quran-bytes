import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// Vite configuration — https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const emitSourcemaps = mode === 'development'

  return {
    base: '/',
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: emitSourcemaps ? 'inline' : false,
      minify: !emitSourcemaps,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-redux': ['@reduxjs/toolkit', 'react-redux', 'redux-persist'],
            'vendor-motion': ['gsap', 'framer-motion'],
            'vendor-i18n': ['i18next', 'react-i18next'],
            'vendor-http': ['axios', 'dayjs'],
            'vendor-forms': ['formik', 'yup'],
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: parseInt(process.env.PORT || '8443', 10),
      strictPort: true,
    },
    preview: {
      host: '0.0.0.0',
      port: parseInt(process.env.PORT || '8443', 10),
    },
  }
})
