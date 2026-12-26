import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { aifBridge } from './plugins/bridge/index.ts'
import { backendApiPlugin } from './plugins/backend-api.ts'

// Locked file: the runner and the publisher depend on this shape. Hosts and the
// HMR port come from the environment, never from a site's edits.
const allowedHosts = (process.env.AIF_ALLOWED_HOSTS ?? '').split(',').filter(Boolean)

const root = fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '')

export default defineConfig(({ command }) => {
  const dev = command === 'serve'
  return {
    plugins: [
      react(dev ? { jsxImportSource: '@aif/jsx' } : {}),
      tailwindcss(),
      backendApiPlugin(),
      ...(dev ? [aifBridge()] : []),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@aif/jsx': fileURLToPath(new URL('./plugins/bridge/jsx', import.meta.url)),
      },
    },
    define: {
      __AIF_BADGE__: JSON.stringify(false),
      __AIF_ROOT__: JSON.stringify(root),
    },
    server: {
      host: true,
      port: 5173,
      allowedHosts: allowedHosts.length > 0 ? allowedHosts : undefined,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 300,
      rollupOptions: {
        output: {
          manualChunks: (id: string) => {
            if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react'
            if (/node_modules\/lucide-react\//.test(id)) return 'icons'
            return undefined
          },
        },
      },
    },
  }
})
