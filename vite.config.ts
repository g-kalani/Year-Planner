import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import vercel from './vercel.json' with { type: 'json' }

/** `vite preview` sends the production headers, so the tests run under the real content security policy. */
function previewHeaders(mode: string) {
  const local = loadEnv(mode, process.cwd()).VITE_SUPABASE_URL ?? ''
  return Object.fromEntries(vercel.headers[0]!.headers.map(({ key, value }) => [key, value.replaceAll('https://*.supabase.co', `https://*.supabase.co ${local}`)]))
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true, headers: previewHeaders(mode) },
  build: { chunkSizeWarningLimit: 900 },
}))
