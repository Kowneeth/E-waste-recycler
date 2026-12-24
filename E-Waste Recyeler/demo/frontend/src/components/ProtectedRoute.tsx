import { Navigate, Outlet } from 'react-router-dom'
import { TOKEN_KEY } from '../services/api'

export function ProtectedRoute() {
  return localStorage.getItem(TOKEN_KEY)
    ? <Outlet />
    : <Navigate to="/login" replace />
}
