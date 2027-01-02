'use client'
// /pay: invoice number + the job's zip code -> the amount due and Square's
// payment page. The lookup is done in JM (functions/api/pay.js); nothing
// about the customer comes back, only the invoice number and the amount.
import { FormEvent, useEffect, useRef, useState } from 'react'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void }
  }
}

export default function PayForm() {
  const [number, setNumber] = useState('')
  const [zip, setZip] = useState('')
  const [honey, setHoney] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [found, setFound] = useState<{ invoice_number: string; due: number; url: string } | null>(null)
  const tsBox = useRef<HTMLDivElement>(null)
  const tsId = useRef<string | null>(null)

  useEffect(() => {
    if (!SITE_KEY || found) return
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
  }, [found])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!number.trim()) { setError('Please enter the invoice number.'); return }
    if (!/^\d{5}$/.test(zip)) { setError('Please enter the 5-digit zip code of the job.'); return }
    setBusy(true)
    try {
      const r = await fetch('/api/pay', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice_number: number, zip, turnstile_token: token, website: honey }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'We could not look up that invoice.')
      setFound(d)
    } catch (err) {
      setError((err as Error).message)
      setToken('')
      if (tsId.current) window.turnstile?.reset(tsId.current)
    } finally {
      setBusy(false)
    }
  }

  if (found) {
    return (
      <div className="border rounded-xl p-5">
        <p className="text-sm text-gray-500">Invoice {found.invoice_number}</p>
        <p className="text-3xl font-bold text-gray-900 mb-1">{money(found.due)}</p>
        <p className="text-gray-700 mb-4">due now</p>
        <a href={found.url} rel="noreferrer noopener"
           className="inline-block bg-blue-700 text-white font-semibold rounded-lg px-6 py-3">
          Pay {money(found.due)} with Square
        </a>
        <p className="text-sm text-gray-500 mt-4">
          You pay on Square&apos;s secure page by card, Apple Pay or Google Pay. Square emails you a receipt.
        </p>
        <button type="button" className="text-sm text-blue-700 underline mt-3"
                onClick={() => { setFound(null); setNumber(''); setZip(''); tsId.current = null }}>
          Pay a different invoice
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate>
      <label className="block mb-4">
        <span className="block text-sm font-semibold text-gray-800 mb-1">Invoice number</span>
        <input value={number} onChange={e => setNumber(e.target.value)} placeholder="e.g. 2624-INV-001"
               autoComplete="off" autoCapitalize="characters" maxLength={40}
               className="w-full border rounded-lg px-4 py-3 text-lg" />
        <span className="block text-xs text-gray-500 mt-1">It&apos;s at the top of your invoice.</span>
      </label>
      <label className="block mb-4">
        <span className="block text-sm font-semibold text-gray-800 mb-1">Zip code of the job</span>
        <input value={zip} onChange={e => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="95123"
               inputMode="numeric" autoComplete="postal-code" className="w-40 border rounded-lg px-4 py-3 text-lg" />
      </label>
      <input type="text" name="website" value={honey} onChange={e => setHoney(e.target.value)}
             tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div ref={tsBox} className="mb-4" />
      {error && <p className="text-red-700 mb-4" role="alert">{error}</p>}
      <button type="submit" disabled={busy || (!!SITE_KEY && !token)}
              className="bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-lg px-6 py-3">
        {busy ? 'Looking it up…' : 'Find my invoice'}
      </button>
    </form>
  )
}
