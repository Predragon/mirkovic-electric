'use client'
// "Pick a visit time" on a customer's private page: open times from Lenny's
// JM calendar; the visit lands on this customer's job in JM.
import { useState } from 'react'
import SlotPicker, { type Day } from '@/components/booking/SlotPicker'
import SmsConsent from '@/components/booking/SmsConsent'

export type Booking = { can_book: boolean; visit: { starts_at: string; label: string } | null }

export default function BookVisit({ token, booking, onDone }: { token: string; booking: Booking; onDone: () => void }) {
  const [days, setDays] = useState<Day[] | null>(null)
  const [slot, setSlot] = useState({ start: '', label: '' })
  const [smsOk, setSmsOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const base = `/api/c/${encodeURIComponent(token)}`

  if (booking.visit) {
    return (
      <div className="rounded-xl bg-green-50 p-4 mb-6" data-testid="visit-booked">
        <p className="text-sm text-green-900 font-semibold">Your visit</p>
        <p className="text-green-900 text-lg font-semibold">{booking.visit.label}</p>
        <p className="text-sm text-green-900 mt-1">To change it, call or text <a className="font-semibold underline" href="tel:+14089002672">(408) 900-2672</a>.</p>
      </div>
    )
  }
  if (!booking.can_book) return null

  const open = async () => {
    setError('')
    setBusy(true)
    try {
      const r = await fetch(`${base}/slots`, { cache: 'no-store' })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'We could not load the open times.')
      setDays(d.days || [])
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  const book = async () => {
    setError('')
    setBusy(true)
    try {
      const r = await fetch(`${base}/book`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot: slot.start, sms_consent: smsOk }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(d.error || 'We could not book the visit.')
        if (d.taken) { setSlot({ start: '', label: '' }); await open() }
        return
      }
      onDone()
    } catch { setError('We could not book the visit. Please call or text (408) 900-2672.') } finally { setBusy(false) }
  }

  return (
    <div className="border rounded-xl p-4 mb-6" data-testid="book-visit">
      <p className="text-lg font-semibold text-gray-900 mb-1">Pick a visit time</p>
      {days === null && (
        <>
          <p className="text-gray-700 mb-3">Choose a time that works for you from Lenny&apos;s open times.</p>
          <button type="button" onClick={open} disabled={busy} className="bg-blue-700 text-white font-semibold rounded-lg px-5 py-3">
            {busy ? 'Loading…' : 'See open times'}
          </button>
        </>
      )}
      {days && !days.length && <p className="text-gray-700">No open times in the coming days. Please call or text (408) 900-2672.</p>}
      {days && days.length > 0 && (
        <div className="space-y-4">
          <SlotPicker days={days} value={slot.start} disabled={busy} onPick={(start, label) => setSlot({ start, label })} />
          <SmsConsent checked={smsOk} onChange={setSmsOk} disabled={busy} />
          <button type="button" onClick={book} disabled={busy || !slot.start} data-testid="link-book"
            className={`w-full rounded-lg px-5 py-3 font-semibold text-white ${busy || !slot.start ? 'bg-gray-400' : 'bg-blue-700'}`}>
            {busy ? 'Booking…' : slot.start ? `Book ${slot.label}` : 'Pick a time'}
          </button>
        </div>
      )}
      {error && <p className="text-red-600 font-semibold mt-3" role="alert">{error}</p>}
    </div>
  )
}
