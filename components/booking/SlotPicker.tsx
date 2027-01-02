'use client'
// Day buttons, then the open times of the picked day. Used by /book and by
// the "Pick a visit time" box on a customer's private page.
import { useState } from 'react'

export type Slot = { start: string; label: string }
export type Day = { date: string; label: string; times: Slot[] }

export default function SlotPicker({ days, value, onPick, disabled }: {
  days: Day[]; value: string; onPick: (start: string, label: string) => void; disabled?: boolean
}) {
  const [day, setDay] = useState(() => days.find(d => d.times.some(t => t.start === value))?.date || days[0]?.date || '')
  const shown = days.find(d => d.date === day) || days[0]
  if (!days.length) return null
  return (
    <div>
      <p className="block text-sm font-semibold text-navy-700 mb-2">Day</p>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="group" aria-label="Day">
        {days.map(d => {
          const [wd, ...rest] = d.label.split(', ')
          const on = d.date === shown?.date
          return (
            <button key={d.date} type="button" disabled={disabled} aria-pressed={on} data-day={d.date}
              onClick={() => setDay(d.date)}
              className={`shrink-0 rounded-lg border px-3 py-2 text-center min-w-[72px] transition-colors ${
                on ? 'bg-navy-800 border-navy-800 text-white' : 'bg-white border-gray-200 text-navy-800 hover:border-accent-500'}`}>
              <span className="block text-xs uppercase tracking-wide">{wd}</span>
              <span className="block font-semibold">{rest.join(', ')}</span>
            </button>
          )
        })}
      </div>
      <p className="block text-sm font-semibold text-navy-700 mt-4 mb-2">Time</p>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" role="group" aria-label="Time">
        {shown?.times.map(t => {
          const on = t.start === value
          return (
            <button key={t.start} type="button" disabled={disabled} aria-pressed={on} data-slot={t.start}
              onClick={() => onPick(t.start, `${shown.label} at ${t.label}`)}
              className={`rounded-lg border py-2 font-semibold transition-colors ${
                on ? 'bg-accent-500 border-accent-500 text-white' : 'bg-white border-gray-200 text-navy-800 hover:border-accent-500'}`}>
              {t.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
