import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { logout, TOKEN_KEY } from '../services/api'

export function AppShell() {
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      navigate('/login', { replace: true })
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
        <Outlet />
      </main>
    </div>
  )
}
