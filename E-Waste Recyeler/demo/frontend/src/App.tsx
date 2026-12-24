import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthPage } from './features/auth/AuthPage'

const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then(module => ({
    default: module.DashboardPage,
  })))
const HistoryPage = lazy(() =>
  import('./features/history/HistoryPage').then(module => ({
    default: module.HistoryPage,
  })))
const ScannerPage = lazy(() =>
  import('./features/scanner/ScannerPage').then(module => ({
    default: module.ScannerPage,
  })))

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Suspense fallback={<p>Loading...</p>}><DashboardPage /></Suspense>} />
            <Route path="scanner" element={<Suspense fallback={<p>Loading...</p>}><ScannerPage /></Suspense>} />
            <Route path="history" element={<Suspense fallback={<p>Loading...</p>}><HistoryPage /></Suspense>} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
