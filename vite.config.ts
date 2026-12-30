import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import vercel from './vercel.json' with { type: 'json' }

/** `vite preview` sends the production headers, so the tests run under the real content security policy. */
function previewHeaders(mode: string) {
  const local = loadEnv(mode, process.cwd()).VITE_SUPABASE_URL ?? ''
  return Object.fromEntries(vercel.headers[0]!.headers.map(({ key, value }) => [key, value.replaceAll('https://*.supabase.co', `https://*.supabase.co ${local}`)]))
}

/** Writes the service worker, with the names of every file the journal needs to open without a connection. */
function serviceWorker(): Plugin {
  // Alphabets the book is unlikely to need are fetched, and then kept, when they are first used.
  const needed = (name: string) => /\.(js|css)$/.test(name) || /-(latin|latin-ext|extra)-\d.*\.woff2$/.test(name)
  return {
    name: 'journal-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = ['/', '/icon.svg', '/icon-192.png', '/manifest.webmanifest', ...Object.keys(bundle).filter(needed).map((name) => `/${name}`).sort()]
      const source = readFileSync('src/offline/sw.js', 'utf8')
      const version = createHash('sha256').update(source + files.join()).digest('hex').slice(0, 12)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)) })
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), serviceWorker()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true, headers: previewHeaders(mode) },
  build: { chunkSizeWarningLimit: 900 },
}))
