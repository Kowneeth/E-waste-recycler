import { useEffect, useState } from 'react'
import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { history } from '../../services/api'
import type { ScanRecord } from '../../types/api'

export function HistoryPage() {
  const [records, setRecords] = useState<ScanRecord[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    history().then(response => setRecords(response.data.content))
      .catch(exception => setError(exception instanceof Error ? exception.message : 'Unable to load history'))
  }, [])

  const counts = records.reduce<Record<string, number>>((result, record) => {
    result[record.itemName] = (result[record.itemName] ?? 0) + 1
    return result
  }, {})
  const chartData = Object.entries(counts).map(([name, value]) => ({ name, value }))

  return (
    <section>
      <h1 className="text-3xl font-bold text-emerald-800">Scan history</h1>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-6 h-80 rounded-xl bg-white p-6 shadow">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" fill="#047857" label />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow">
        <table className="w-full">
          <thead><tr><th className="p-3 text-left">Item</th><th className="p-3 text-left">Category</th><th className="p-3 text-left">Timestamp</th></tr></thead>
          <tbody>{records.map(record => <tr key={record.id}><td className="p-3">{record.itemName}</td><td className="p-3">{record.category}</td><td className="p-3">{record.timestamp}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  )
}
