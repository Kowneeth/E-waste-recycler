import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, register, TOKEN_KEY } from '../../services/api'

export function AuthPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    try {
      const response = mode === 'login'
        ? await login(email, password)
        : await register(String(form.get('fullName')), email, password)
      localStorage.setItem(TOKEN_KEY, response.token)
      navigate('/', { replace: true })
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Authentication failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-50 px-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <h1 className="text-3xl font-bold text-emerald-800">Smart E-Waste</h1>
        <p className="mt-2 text-slate-600">
          {mode === 'login' ? 'Sign in to continue.' : 'Create an account.'}
        </p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="block">
              <span className="font-medium">Full name</span>
              <input name="fullName" required minLength={1} className="mt-1 w-full rounded border p-3" />
            </label>
          )}
          <label className="block">
            <span className="font-medium">Email</span>
            <input name="email" type="email" required className="mt-1 w-full rounded border p-3" />
          </label>
          <label className="block">
            <span className="font-medium">Password</span>
            <input name="password" type="password" required minLength={8} className="mt-1 w-full rounded border p-3" />
          </label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button disabled={busy} type="submit" className="w-full rounded bg-emerald-700 p-3 font-bold text-white disabled:opacity-60">
            {busy ? 'Connecting...' : mode === 'login' ? 'Login' : 'Register'}
          </button>
        </form>
        <button type="button" className="mt-5 text-emerald-800 underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
        </button>
      </section>
    </div>
  )
}
