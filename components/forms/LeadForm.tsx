'use client'

// Any form set up in JM (Settings → Website forms): the Contact form, the EV charger quote.
// Sends to /api/contact (functions/api/contact), which puts the request in JM as a Lead
// (with the answers, so the guided estimate starts filled in) and in HighLevel.
// Photos are optional unless the form says so: each one is shrunk on the phone and sent
// after the request itself, so "Thanks" never waits on them.

import { useEffect, useMemo, useRef, useState, FormEvent } from 'react'
import { cameFrom } from '@/lib/attribution'
import { FORMS, LEAD_FIELDS, evRange, formDef, money, type Field } from '@/lib/forms'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''
const MAX_SIDE = 1400

type Values = Record<string, string | boolean>
type Pick = { file: File; ask: string; caption: string }

// US phone: keep 10 digits (a leading 1 is dropped) and show (408) 555-1234 while typing.
function phoneDigits(v: string) {
  let d = v.replace(/\D/g, '')
  if (d.length === 11 && d[0] === '1') d = d.slice(1)
  return d
}
function formatPhone(v: string) {
  let d = v.replace(/\D/g, '')
  if (d[0] === '1') d = d.slice(1)
  d = d.slice(0, 10)
  if (d.length < 4) return d.length ? `(${d}` : ''
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: Record<string, unknown>) => string
      reset: (id?: string) => void
    }
  }
}

// Shrink a photo in the browser. Returns base64 JPEG without the data: prefix.
async function shrink(file: File): Promise<{ data: string; type: string }> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', 0.7)
    return { data: url.slice(url.indexOf(',') + 1), type: 'image/jpeg' }
  } catch {
    // Browser can't read it (rare): send the original if it's small enough.
    if (file.size > 6 * 1024 * 1024) throw new Error('too large')
    const buf = new Uint8Array(await file.arrayBuffer())
    let bin = ''
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...Array.from(buf.subarray(i, i + 0x8000)))
    return { data: btoa(bin), type: file.type || 'image/jpeg' }
  }
}

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

export default function LeadForm({ formId }: { formId: 'contact' | 'ev_quote' }) {
  const def = formDef(formId)
  const fields = useMemo(() => def.fields.filter(x => !x.hidden), [def])
  const asks = def.photos.asks
  const freeOnly = asks.length === 1 && asks[0].key === 'any'   // one "any photos" note, no slots
  const [f, setF] = useState<Values>({})
  const [honey, setHoney] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [photos, setPhotos] = useState<Pick[]>([])
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const thanks = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (sent && thanks.current) {
      const top = thanks.current.getBoundingClientRect().top + window.scrollY - 170
      window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' })
    }
  }, [sent])
  const [submitError, setSubmitError] = useState('')
  const [photoStatus, setPhotoStatus] = useState('')
  const [token, setToken] = useState('')
  const [smsOk, setSmsOk] = useState(false)
  const tsBox = useRef<HTMLDivElement>(null)
  const tsId = useRef<string | undefined>(undefined)

  // Cloudflare Turnstile (spam check), usually invisible to real people.
  useEffect(() => {
    if (!SITE_KEY || sent) return
    const draw = () => {
      if (window.turnstile && tsBox.current && !tsId.current) {
        tsId.current = window.turnstile.render(tsBox.current, {
          sitekey: SITE_KEY,
          callback: (t: string) => setToken(t),
          'expired-callback': () => setToken(''),
        })
      }
    }
    if (window.turnstile) { draw(); return }
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = draw
    document.head.appendChild(s)
  }, [sent])

  const quote = formId === 'ev_quote' ? evRange(FORMS.ev_table, f) : null
  const str = (k: string) => (typeof f[k] === 'string' ? (f[k] as string) : '')

  const setValue = (key: string, value: string | boolean) => {
    setF(prev => ({ ...prev, [key]: key === 'phone' && typeof value === 'string' ? formatPhone(value) : value }))
    if (errors[key]) setErrors(prev => { const n = { ...prev }; delete n[key]; return n })
  }

  const addPhotos = (ask: string, caption: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []).filter(p => p.type.startsWith('image/') || /\.heic$/i.test(p.name))
    setPhotos(prev => [...prev, ...picked.map(file => ({ file, ask, caption }))].slice(0, def.photos.max))
    if (errors[`photo:${ask}`]) setErrors(prev => { const n = { ...prev }; delete n[`photo:${ask}`]; return n })
    e.target.value = ''
  }

  const validate = () => {
    const err: Record<string, string> = {}
    for (const x of fields) {
      const v = f[x.key]
      const empty = x.kind === 'checkbox' ? !v : !String(v ?? '').trim()
      if (x.key === 'phone') { if (phoneDigits(str('phone')).length !== 10) err.phone = 'Please enter a valid phone number' }
      else if (x.key === 'name' && str('name').trim().length < 2) err.name = 'Name is required'
      else if (x.required && empty) err[x.key] = x.kind === 'select' ? 'Please pick one' : `${x.label} is required`
      else if (x.kind === 'email' && !empty && !isEmail(String(v).trim())) err[x.key] = 'Please enter a valid email'
    }
    for (const a of asks) if (a.required && !photos.some(p => p.ask === a.key)) err[`photo:${a.key}`] = 'Please add this photo'
    setErrors(err)
    return Object.keys(err).length === 0
  }

  const sendPhotos = async (sub: string, list: Pick[]) => {
    let failed = 0
    for (let i = 0; i < list.length; i++) {
      setPhotoStatus(`Uploading photo ${i + 1} of ${list.length}…`)
      try {
        const { data, type } = await shrink(list[i].file)
        const r = await fetch('/api/contact/photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ submission_id: sub, content_type: type, data, caption: list[i].caption.slice(0, 80) }),
        })
        if (!r.ok) failed++
      } catch {
        failed++
      }
    }
    setPhotoStatus(failed
      ? `${list.length - failed} of ${list.length} photos sent. We'll ask for the rest by text.`
      : `${list.length} photo${list.length > 1 ? 's' : ''} sent. Thank you!`)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitError('')
    if (!validate()) {
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid=true], [data-photo-error]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0)
      return
    }
    if (SITE_KEY && !token) {
      setSubmitError('Please wait a moment for the spam check, then press Send again.')
      return
    }
    setBusy(true)
    const sub = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, '')
    const lead: Record<string, unknown> = {}
    const answers: Values = {}
    for (const x of fields) {
      const v = f[x.key]
      if (v === undefined || v === '') continue
      if (LEAD_FIELDS.has(x.key)) lead[x.key] = v
      else answers[x.key] = v
    }
    if (def.job_type && !lead.service) lead.service = def.job_type
    try {
      const r = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...lead, website: honey, form: formId, answers, shown_range: quote || undefined,
          sms_consent: smsOk, submission_id: sub, turnstile_token: token, attribution: cameFrom(),
        }),
      })
      const out = await r.json().catch(() => ({}))
      if (!r.ok || !out.success) throw new Error(out.error || 'Submission failed')
      const toSend = photos
      setSent(true)
      setF({})
      setSmsOk(false)
      setPhotos([])
      if (toSend.length) sendPhotos(out.submission_id || sub, toSend)
    } catch (err) {
      setSubmitError(err instanceof Error && err.message !== 'Submission failed'
        ? err.message
        : 'Failed to send. Please call or text (408) 900-2672 instead.')
      if (tsId.current) window.turnstile?.reset(tsId.current)
      setToken('')
    } finally {
      setBusy(false)
    }
  }

  const input = (key: string) =>
    `w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-500 transition-colors ${
      errors[key] ? 'border-red-500 bg-red-50' : 'border-gray-200 bg-white'
    }`
  const label = 'block text-sm font-semibold text-navy-700 mb-2'
  const AUTO: Record<string, string> = { name: 'name', phone: 'tel', email: 'email', address: 'street-address', city: 'address-level2', zip: 'postal-code' }

  const control = (x: Field) => {
    const id = `${formId}-${x.key}`
    const aria = {
      'aria-invalid': errors[x.key] ? 'true' as const : 'false' as const,
      'aria-describedby': errors[x.key] ? `${id}-error` : x.help ? `${id}-help` : undefined,
    }
    if (x.kind === 'checkbox') {
      return (
        <label className="flex items-start gap-3 text-sm text-navy-700 cursor-pointer">
          <input type="checkbox" id={id} checked={f[x.key] === true} onChange={e => setValue(x.key, e.target.checked)}
                 disabled={busy} className="mt-1 h-4 w-4 shrink-0 accent-accent-500" {...aria} />
          <span className="font-semibold">{x.label}{x.required && <span className="text-red-500"> *</span>}</span>
        </label>
      )
    }
    const head = (
      <label htmlFor={id} className={label}>
        {x.label}{x.required && <span className="text-red-500"> *</span>}
      </label>
    )
    let box
    if (x.kind === 'select') {
      box = (
        <select id={id} value={str(x.key)} onChange={e => setValue(x.key, e.target.value)} className={input(x.key)} disabled={busy} {...aria}>
          <option value="">{x.required ? 'Pick one' : 'No preference'}</option>
          {(x.options || []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
    } else if (x.kind === 'textarea') {
      box = (
        <textarea id={id} value={str(x.key)} onChange={e => setValue(x.key, e.target.value)} rows={4}
                  className={`${input(x.key)} resize-none`} disabled={busy} placeholder={x.placeholder} {...aria} />
      )
    } else {
      box = (
        <input type={x.kind === 'number' ? 'number' : x.kind} id={id} value={str(x.key)} onChange={e => setValue(x.key, e.target.value)}
               className={input(x.key)} placeholder={x.placeholder} disabled={busy} autoComplete={AUTO[x.key]}
               inputMode={x.kind === 'number' ? 'decimal' : undefined} {...aria} />
      )
    }
    return <>{head}{x.help && <p id={`${id}-help`} className="-mt-1 mb-2 text-gray-500 text-sm">{x.help}</p>}{box}</>
  }

  if (sent) {
    return (
      <div ref={thanks} className="bg-green-50 border-2 border-green-200 rounded-lg p-8 text-center">
        <div className="text-4xl mb-4">✓</div>
        <h3 className="text-xl font-semibold text-green-800 mb-2">Thank You!</h3>
        <p className="text-green-700 mb-4">
          We got your request and will get back to you within 24 business hours.
        </p>
        {photoStatus && <p className="text-green-700 text-sm mb-4" aria-live="polite">{photoStatus}</p>}
        <p className="text-green-600 text-sm mb-6">
          For urgent requests, call <a href="tel:(408)900-2672" className="font-semibold hover:underline">(408) 900-2672</a>
        </p>
        <button onClick={() => { setSent(false); setPhotoStatus(''); tsId.current = undefined }}
                className="text-green-700 underline hover:no-underline text-sm">
          Send another request
        </button>
      </div>
    )
  }

  const photoList = (ask: string) => photos.map((p, i) => ({ p, i })).filter(x => x.p.ask === ask)
  const room = photos.length < def.photos.max
  const addButton = (ask: string, caption: string, text: string) => room && (
    <label className="inline-block cursor-pointer px-4 py-2 border border-gray-300 rounded-lg text-sm text-navy-700 hover:bg-gray-50">
      {text}
      <input type="file" accept="image/*" multiple className="sr-only" onChange={addPhotos(ask, caption)} disabled={busy}
             data-testid={`photo-${ask}`} />
    </label>
  )
  const picked = (ask: string) => {
    const list = photoList(ask)
    return list.length > 0 && (
      <ul className="mb-2 space-y-1">
        {list.map(({ p, i }) => (
          <li key={i} className="flex items-center justify-between text-sm bg-gray-50 rounded px-3 py-2">
            <span className="truncate">{p.file.name}</span>
            <button type="button" className="text-red-500 ml-3" disabled={busy}
                    onClick={() => setPhotos(prev => prev.filter((_, j) => j !== i))}>Remove</button>
          </li>
        ))}
      </ul>
    )
  }

  // The price box shows once the questions it needs are answered.
  const quoteBox = formId === 'ev_quote' && FORMS.ev_table && (
    <div className="rounded-lg border-2 border-accent-200 bg-accent-50 p-5" aria-live="polite" data-testid="ev-quote">
      {quote ? (
        <>
          <p className="text-sm font-semibold text-navy-700">Your price range</p>
          <p className="text-3xl font-bold text-navy-900 my-1">{money(quote[0])} – {money(quote[1])}</p>
          <p className="text-sm text-gray-600">{FORMS.ev_table.note}{str('city') ? '' : ' Add your city for the permit cost there.'}</p>
        </>
      ) : (
        <p className="text-sm text-navy-700">Answer the questions above to see a price range.</p>
      )}
    </div>
  )
  const lastPriced = Math.max(...fields.map((x, i) => (['panel_size', 'distance', 'charger', 'charger_by'].includes(x.key) ? i : -1)))

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {submitError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm" role="alert">
          {submitError}
        </div>
      )}

      {fields.map((x, i) => (
        <div key={x.key}>
          <div>
            {control(x)}
            {errors[x.key] && <p id={`${formId}-${x.key}-error`} className="mt-1 text-sm text-red-500" role="alert">{errors[x.key]}</p>}
          </div>
          {i === lastPriced && <div className="mt-6">{quoteBox}</div>}
        </div>
      ))}

      {def.photos.max > 0 && (
        <div>
          <span className={label}>Photos{asks.some(a => a.required) ? '' : ' (optional)'}</span>
          {freeOnly ? (
            <>
              <p className="text-gray-500 text-sm mb-2">{asks[0].label}</p>
              {picked('any')}
              {addButton('any', '', '+ Add photos')}
            </>
          ) : (
            <div className="space-y-4">
              {asks.map(a => (
                <div key={a.key} data-photo-error={errors[`photo:${a.key}`] ? 'true' : undefined}>
                  <p className="text-sm text-navy-700 mb-1">{a.label}{a.required && <span className="text-red-500"> *</span>}</p>
                  {picked(a.key)}
                  {photoList(a.key).length === 0 && addButton(a.key, a.label, '+ Add photo')}
                  {errors[`photo:${a.key}`] && <p className="mt-1 text-sm text-red-500" role="alert">{errors[`photo:${a.key}`]}</p>}
                </div>
              ))}
              {picked('more')}
              {addButton('more', '', '+ More photos')}
            </div>
          )}
        </div>
      )}

      {/* Honeypot: hidden from people, bots fill it in. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor={`${formId}-website`}>Website</label>
        <input type="text" id={`${formId}-website`} name="website" tabIndex={-1} autoComplete="off" value={honey} onChange={e => setHoney(e.target.value)} />
      </div>

      <label className="flex items-start gap-3 text-sm text-gray-600 cursor-pointer">
        <input type="checkbox" checked={smsOk} onChange={e => setSmsOk(e.target.checked)} disabled={busy}
               className="mt-1 h-4 w-4 shrink-0 accent-accent-500" />
        <span>
          Yes, Mirkovic Electric may text me about my request and appointments. Msg frequency varies.
          Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. Consent is not required to get service. See our <a href="/privacy/" target="_blank" className="underline">Privacy Policy</a>.
        </span>
      </label>

      {SITE_KEY && <div ref={tsBox} />}

      <button
        type="submit"
        disabled={busy}
        className={`w-full py-4 rounded-lg font-semibold text-white transition-all ${
          busy ? 'bg-gray-400 cursor-not-allowed'
               : 'bg-accent-500 hover:bg-accent-600 active:transform active:scale-[0.99] shadow-lg shadow-accent-500/20'
        }`}
      >
        {busy ? 'Sending…' : def.button || 'Send Request'}
      </button>
      <p className="text-gray-500 text-xs text-center">
        By sending, you agree we may call or email you about your request.
      </p>
    </form>
  )
}
