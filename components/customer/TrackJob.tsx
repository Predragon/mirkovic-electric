'use client'
// "Where your job is" on the private page: the steps (permit and inspection
// only when the job has a permit), the next visit, and what is due, with a
// Square pay button per open invoice. Data: the "track" part of /api/c/<token>.
import { useState } from 'react'

export type Track = {
  stage: string
  steps: { key: string; label: string }[]
  next_visit: { when: string; label: string; what: string } | null
  balance_due: number
  job_left: number
  invoices: { number: string; date: string; due: number }[]
}

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

export default function TrackJob({ token, track }: { token: string; track: Track }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const at = Math.max(0, track.steps.findIndex(s => s.key === track.stage))

  const pay = async (number: string) => {
    setBusy(number); setError('')
    try {
      const r = await fetch(`/api/c/${encodeURIComponent(token)}/pay`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ invoice_number: number }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d.url) throw new Error(d.error || 'We could not open the payment page.')
      window.location.href = d.url
    } catch (e) {
      setError((e as Error).message); setBusy('')
    }
  }

  return (
    <div className="border rounded-xl p-4 mb-6">
      <p className="text-sm font-semibold text-gray-800 mb-3">Where your job is</p>
      <ol className="flex items-start gap-1 -mx-2 mb-4" aria-label="Job progress">
        {track.steps.map((s, i) => {
          const done = i < at || track.stage === 'done'
          const now = i === at && track.stage !== 'done'
          return (
            <li key={s.key} className="flex-1 min-w-0 flex flex-col items-center text-center relative"
                aria-current={now ? 'step' : undefined}>
              {i > 0 && <span className={`absolute top-3 right-1/2 w-full h-0.5 ${i <= at ? 'bg-blue-700' : 'bg-gray-200'}`} />}
              <span className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                ${done ? 'bg-blue-700 text-white' : now ? 'bg-white border-2 border-blue-700 text-blue-700' : 'bg-gray-200 text-gray-500'}`}>
                {done ? '✓' : i + 1}
              </span>
              <span className={`mt-1 px-0.5 text-[10.5px] sm:text-xs leading-tight ${now ? 'font-semibold text-blue-700' : 'text-gray-600'}`}>{s.label}</span>
            </li>
          )
        })}
      </ol>
      {track.next_visit && (
        <p className="text-gray-800 mb-2">
          <span className="font-semibold">Next {track.next_visit.what === 'Visit' ? 'visit' : 'step'}:</span>{' '}
          {track.next_visit.what !== 'Visit' ? `${track.next_visit.what}, ` : ''}{track.next_visit.label}
        </p>
      )}
      {track.balance_due > 0 ? (
        <div className="mt-3">
          <p className="text-gray-800"><span className="font-semibold">Balance due:</span> {money(track.balance_due)}</p>
          {track.invoices.map(inv => (
            <div key={inv.number} className="flex items-center justify-between gap-3 mt-2 bg-gray-50 rounded-lg p-3">
              <span className="text-sm text-gray-700 min-w-0"><span className="whitespace-nowrap">Invoice {inv.number}</span><br />{money(inv.due)}</span>
              <button type="button" disabled={!!busy} onClick={() => pay(inv.number)}
                      className="shrink-0 whitespace-nowrap bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-lg px-4 py-2">
                {busy === inv.number ? 'Opening…' : 'Pay now'}
              </button>
            </div>
          ))}
          {error && <p className="text-red-700 mt-2" role="alert">{error}</p>}
        </div>
      ) : (
        track.stage !== 'estimate' && <p className="text-gray-800"><span className="font-semibold">Balance due:</span> nothing right now</p>
      )}
      {track.job_left > track.balance_due + 0.005 && (
        <p className="text-sm text-gray-500 mt-2">Left on the whole job: {money(track.job_left)}</p>
      )}
    </div>
  )
}
