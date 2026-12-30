import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CoverScreen } from './book/CoverScreen'
import { OpenBook } from './book/OpenBook'
import { RequireSession } from './book/RequireSession'
import { useSafeKeeping } from './book/useSafeKeeping'
import { AuthProvider } from './data/auth'
import { isConfigured } from './lib/supabase'

const PrintedYear = lazy(() => import('./pages/print/PrintedYear').then((m) => ({ default: m.PrintedYear })))

export function App() {
  useSafeKeeping()
  if (!isConfigured) {
    return (
      <main className="desk items-center justify-center p-6 text-center">
        <h1 className="title">Almost ready</h1>
        <p className="mt-2 max-w-md">The journal does not know its database yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as described in docs/08-deployment-guide.md, then start it again.</p>
      </main>
    )
  }
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<CoverScreen key="cover" />} />
          <Route path="/login" element={<CoverScreen key="cover" />} />
          <Route path="/journal/:slug" element={<RequireSession><OpenBook /></RequireSession>} />
          <Route path="/print" element={<RequireSession><Suspense fallback={<div className="desk" />}><PrintedYear /></Suspense></RequireSession>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
