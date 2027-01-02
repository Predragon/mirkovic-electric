'use client'
// /book: pick an open time from Lenny's calendar, then who and where.
// The times come live from JM (functions/api/book/slots.js); the booking is
// checked again in JM, so a time someone else just took is refused.
import { FormEvent, useEffect, useRef, useState } from 'react'
import SlotPicker, { type Day } from './SlotPicker'
import SmsConsent from './SmsConsent'
import { cameFrom } from '@/lib/attribution'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
const SERVICES = ['EV charger', 'Panel upgrade', 'Subpanel', 'Lighting', 'Outlets or circuits', 'Troubleshooting', 'Other']

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void }
  }
}

const phoneShape = (v: string) => {
  const d = v.replace(/\D/g, '').replace(/^1(?=\d{10})/, '').slice(0, 10)
  if (d.length < 4) return d.length ? `(${d}` : ''
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

type Slots = { on: boolean; days: Day[]; visit_min?: number; title?: string }

export default function BookForm() {
  const [slots, setSlots] = useState<Slots | null>(null)
  const [loadError, setLoadError] = useState('')
  const [slot, setSlot] = useState({ start: '', label: '' })
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', city: '', zip: '', service: '', message: '' })
  const [smsOk, setSmsOk] = useState(false)
  const [honey, setHoney] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ label: string; texts: boolean; already: boolean } | null>(null)
  const [token, setToken] = useState('')
  const sub = useRef('')
  const tsBox = useRef<HTMLDivElement>(null)
  const tsId = useRef<string | undefined>(undefined)

  const load = () =>
    fetch('/api/book/slots', { cache: 'no-store' })
      .then(async r => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'We could not load the open times.')
        setSlots(d)
      })
      .catch(e => setLoadError(e.message))

  useEffect(() => { sub.current = crypto.randomUUID(); load() }, [])

  useEffect(() => {
    if (!SITE_KEY || done || !slots?.on) return
    const draw = () => {
      if (window.turnstile && tsBox.current && !tsId.current) {
        tsId.current = window.turnstile.render(tsBox.current, {
          sitekey: SITE_KEY, callback: (t: string) => setToken(t), 'expired-callback': () => setToken(''),
        })
      }
    }
    if (window.turnstile) { draw(); return }
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = draw
    document.head.appendChild(s)
  }, [done, slots?.on])

  const set = (k: keyof typeof f, v: string) => setF(o => ({ ...o, [k]: k === 'phone' ? phoneShape(v) : v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!slot.start) { setError('Please pick a time.'); return }
    if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length !== 10 || !f.address.trim() || !f.city.trim()) {
      setError('Please fill in your name, phone and the address for the visit.')
      return
    }
    setBusy(true)
    try {
      const r = await fetch('/api/book', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, slot: slot.start, sms_consent: smsOk, submission_id: sub.current,
                               turnstile_token: token, website: honey, attribution: cameFrom() }),
      })
      const out = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(out.error || 'We could not book the visit. Please call or text (408) 900-2672.')
        if (out.taken) { setSlot({ start: '', label: '' }); load() }
        return
      }
      setDone({ label: out.visit?.label || slot.label, texts: !!out.texts, already: !!out.already })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setError('We could not book the visit. Please call or text (408) 900-2672.')
    } finally {
      setBusy(false)
      setToken('')
      if (tsId.current) window.turnstile?.reset(tsId.current)
    }
  }

  const input = 'w-full px-4 py-3 border border-gray-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500'
  const label = 'block text-sm font-semibold text-navy-700 mb-2'
  const call = <a className="text-accent-600 font-semibold" href="tel:+14089002672">(408) 900-2672</a>

  if (done) {
    return (
      <div className="text-center py-6" data-testid="book-done">
        <div className="text-5xl mb-4">✓</div>
        <h2 className="text-2xl font-bold text-navy-900 mb-2">{done.already ? 'You already have a visit booked' : 'Your visit is booked'}</h2>
        <p className="text-xl text-navy-800 font-semibold mb-4">{done.label}</p>
        <p className="text-gray-700">
          {done.texts ? 'We will text you a confirmation, and a reminder the evening before. ' : ''}
          Need to change it? Call or text {call}.
        </p>
      </div>
    )
  }
  if (loadError) return <p className="text-gray-700">{loadError} Or call or text {call}.</p>
  if (!slots) return <p className="text-gray-500">Loading open times…</p>
  if (!slots.on || !slots.days.length) {
    return (
      <div data-testid="book-closed">
        <p className="text-gray-700 mb-3">
          {slots.on ? 'All visit times in the coming days are taken.' : 'Online booking is not open right now.'}{' '}
          Call or text {call}, or <a className="text-accent-600 font-semibold" href="/contact/">send a request</a> and we will get back to you with a time.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <SlotPicker days={slots.days} value={slot.start} disabled={busy} onPick={(start, l) => setSlot({ start, label: l })} />
      {slot.start && <p className="rounded-lg bg-accent-50 text-navy-900 px-4 py-3 font-semibold" data-testid="book-picked">{slot.label}{slots.visit_min ? ` · about ${slots.visit_min >= 60 ? `${slots.visit_min / 60} hour${slots.visit_min > 60 ? 's' : ''}` : `${slots.visit_min} min`}` : ''}</p>}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2"><label className={label} htmlFor="b-name">Name <span className="text-red-500">*</span></label>
          <input id="b-name" className={input} autoComplete="name" value={f.name} onChange={e => set('name', e.target.value)} disabled={busy} /></div>
        <div><label className={label} htmlFor="b-phone">Phone <span className="text-red-500">*</span></label>
          <input id="b-phone" className={input} type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={e => set('phone', e.target.value)} disabled={busy} /></div>
        <div><label className={label} htmlFor="b-email">Email</label>
          <input id="b-email" className={input} type="email" autoComplete="email" value={f.email} onChange={e => set('email', e.target.value)} disabled={busy} /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="b-address">Street address for the visit <span className="text-red-500">*</span></label>
          <input id="b-address" className={input} autoComplete="street-address" value={f.address} onChange={e => set('address', e.target.value)} disabled={busy} /></div>
        <div><label className={label} htmlFor="b-city">City <span className="text-red-500">*</span></label>
          <input id="b-city" className={input} autoComplete="address-level2" value={f.city} onChange={e => set('city', e.target.value)} disabled={busy} /></div>
        <div><label className={label} htmlFor="b-zip">ZIP</label>
          <input id="b-zip" className={input} inputMode="numeric" autoComplete="postal-code" value={f.zip} onChange={e => set('zip', e.target.value)} disabled={busy} /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="b-service">What is the visit for?</label>
          <select id="b-service" className={input} value={f.service} onChange={e => set('service', e.target.value)} disabled={busy}>
            <option value="">Choose…</option>
            {SERVICES.map(s => <option key={s}>{s}</option>)}
          </select></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="b-message">Anything we should know?</label>
          <textarea id="b-message" className={input} rows={3} value={f.message} onChange={e => set('message', e.target.value)} disabled={busy} /></div>
      </div>

      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="b-website">Website</label>
        <input type="text" id="b-website" tabIndex={-1} autoComplete="off" value={honey} onChange={e => setHoney(e.target.value)} />
      </div>

      <SmsConsent checked={smsOk} onChange={setSmsOk} disabled={busy} />
      {SITE_KEY && <div ref={tsBox} />}
      {error && <p className="text-red-600 font-semibold" role="alert">{error}</p>}
      <button type="submit" disabled={busy} data-testid="book-submit"
        className={`w-full py-4 rounded-lg font-semibold text-white transition-all ${busy ? 'bg-gray-400 cursor-not-allowed' : 'bg-accent-500 hover:bg-accent-600 shadow-lg shadow-accent-500/20'}`}>
        {busy ? 'Booking…' : slot.start ? `Book ${slot.label}` : 'Pick a time above'}
      </button>
      <p className="text-gray-500 text-xs text-center">By booking, you agree we may call or email you about your visit.</p>
    </form>
  )
}
