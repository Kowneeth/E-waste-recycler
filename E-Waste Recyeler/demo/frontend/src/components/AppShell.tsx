import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { logout } from '../services/api'

export function AppShell() {
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('Could not end the server session. Check your connection and try again.')
    }
  }

  return (
    <div className="min-h-screen bg-emerald-50 text-slate-900">
      <header className="border-b border-emerald-100 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
          <span className="mr-auto font-bold text-emerald-800">Smart E-Waste</span>
          <NavLink className="rounded px-3 py-2 hover:bg-emerald-100" to="/">
            Dashboard
          </NavLink>
          <NavLink className="rounded px-3 py-2 hover:bg-emerald-100" to="/scanner">
            Scanner
          </NavLink>
          <NavLink className="rounded px-3 py-2 hover:bg-emerald-100" to="/history">
            History
          </NavLink>
          <button
            type="button"
            className="rounded bg-emerald-700 px-3 py-2 text-white"
            onClick={handleLogout}
          >
            Logout
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        {logoutError && (
          <p className="mb-4 text-red-700" role="alert">
            {logoutError}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}
