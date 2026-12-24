import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { refreshAccessToken } from '../services/api'
import { getAccessToken } from '../services/authStore'

export function ProtectedRoute() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'unauthenticated'>(
    getAccessToken() ? 'authenticated' : 'checking',
  )

  useEffect(() => {
    if (getAccessToken()) return

    let active = true
    void refreshAccessToken().then(token => {
      if (active) {
        setStatus(token ? 'authenticated' : 'unauthenticated')
      }
    })
    return () => {
      active = false
    }
  }, [])

  if (status === 'checking') {
    return <p role="status">Checking session...</p>
  }
  return status === 'authenticated'
    ? <Outlet />
    : <Navigate to="/login" replace />
}
