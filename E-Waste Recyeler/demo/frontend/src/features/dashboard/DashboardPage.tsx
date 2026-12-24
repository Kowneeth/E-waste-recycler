import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { history } from '../../services/api'

export function DashboardPage() {
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    history(0, 1).then(response => setTotal(response.data.totalElements))
      .catch(exception => setError(exception instanceof Error ? exception.message : 'Unable to load dashboard'))
  }, [])

  return (
    <section>
      <h1 className="text-3xl font-bold text-emerald-800">Dashboard</h1>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <article className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-600">Recorded scans</p>
          <p className="text-4xl font-bold">{total}</p>
        </article>
        <article className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-600">Verified environmental impact</p>
          <p className="mt-2 font-bold text-amber-700">Not available</p>
          <p className="text-sm">No verified methodology is configured.</p>
        </article>
      </div>
      <Link to="/scanner" className="mt-6 inline-block rounded bg-emerald-700 px-5 py-3 font-bold text-white">
        Start a scan
      </Link>
    </section>
  )
}
