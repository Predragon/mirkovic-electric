'use client'
// "Approve and sign" on a customer's private page (/c/<token>): read the
// estimate, type your name, sign with a finger or mouse, tick "I accept",
// then pay the deposit on Square. The signature goes through the gateway
// (functions/api/c/[token]/approve.js) to JM; nothing is kept in the browser.
import { useEffect, useRef, useState } from 'react'

export type Approval = {
  signed: boolean
  can_sign?: boolean
  reason?: string | null
  deposit: number
  signer_name?: string
  signed_at?: string
  paid?: boolean
  paid_at?: string | null
  can_pay?: boolean
}

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const day = (s?: string | null) =>
  // a bare YYYY-MM-DD is a calendar day, not midnight UTC (which shows as the day before here)
  s ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T12:00:00' : s).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const inked = useRef(0)

  useEffect(() => {
    const c = ref.current!
    const ratio = window.devicePixelRatio || 1
    c.width = c.offsetWidth * ratio
    c.height = c.offsetHeight * ratio
    const g = c.getContext('2d')!
    g.scale(ratio, ratio)
    g.lineWidth = 2.2
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = '#0f172a'
  }, [])

  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const down = (e: React.PointerEvent) => {
    e.preventDefault()
    ref.current!.setPointerCapture(e.pointerId)
    drawing.current = true
    const [x, y] = at(e)
    const g = ref.current!.getContext('2d')!
    g.beginPath()
    g.moveTo(x, y)
  }
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return
    const [x, y] = at(e)
    const g = ref.current!.getContext('2d')!
    g.lineTo(x, y)
    g.stroke()
    inked.current += 1
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    onChange(inked.current > 8 ? ref.current!.toDataURL('image/png') : '')
  }
  const clear = () => {
    const c = ref.current!
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height)
    inked.current = 0
    onChange('')
  }

  return (
    <div>
      <canvas
        ref={ref}
        data-testid="sign-pad"
        aria-label="Sign here"
        className="w-full h-36 border-2 border-dashed border-gray-300 rounded-lg bg-white touch-none"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
      />
      <div className="flex justify-between text-sm text-gray-500 mt-1">
        <span>Sign above with your finger or mouse</span>
        <button type="button" className="text-blue-700 font-semibold" onClick={clear}>Clear</button>
      </div>
    </div>
  )
}

export default function SignApprove({ token, approval, total, hasPdf, onDone }: {
  token: string
  approval: Approval
  total: number | null
  hasPdf: boolean
  onDone: () => void
}) {
  const [name, setName] = useState('')
  const [sig, setSig] = useState('')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function post(path: string, body: object) {
    const r = await fetch(`/api/c/${encodeURIComponent(token)}/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.')
    return d
  }

  async function sign() {
    setError('')
    setBusy(true)
    try {
      await post('approve', { name, signature: sig, agree })
      onDone()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function pay() {
    setError('')
    setBusy(true)
    try {
      const { url } = await post('deposit', {})
      window.location.href = url
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  if (approval.signed) {
    return (
      <div className="border rounded-xl p-4 mb-6" data-testid="approval-signed">
        <p className="font-semibold text-green-800">
          Signed by {approval.signer_name} on {day(approval.signed_at)}. Thank you!
        </p>
        {approval.paid && approval.deposit > 0 && (
          <p className="text-gray-700 mt-2">Deposit of {money(approval.deposit)} received {day(approval.paid_at)}. We&apos;ll be in touch to schedule.</p>
        )}
        {approval.can_pay && (
          <div className="mt-3">
            <p className="text-gray-700 mb-3">
              The last step is the deposit of <strong>{money(approval.deposit)}</strong>, paid securely through Square
              (card, Apple Pay or Google Pay). It goes toward your total.
            </p>
            <button type="button" disabled={busy} onClick={pay} data-testid="pay-deposit"
              className="bg-green-700 disabled:opacity-50 text-white font-semibold rounded-lg px-5 py-3">
              {busy ? 'Opening Square…' : `Pay the ${money(approval.deposit)} deposit`}
            </button>
            <p className="text-xs text-gray-500 mt-2">Already paid? It can take a minute to show here. Reload the page.</p>
          </div>
        )}
        {error && <p className="text-red-700 mt-3">{error}</p>}
      </div>
    )
  }

  if (!approval.can_sign) {
    return approval.reason ? <p className="text-gray-700 mb-6">{approval.reason}</p> : null
  }

  const ready = name.trim().includes(' ') && sig && agree && !busy
  return (
    <div className="border rounded-xl p-4 mb-6" data-testid="approval-form">
      <h2 className="text-lg font-bold text-gray-900 mb-1">Approve and sign</h2>
      <p className="text-gray-700 mb-4">
        Please {hasPdf ? 'open and read the estimate above' : 'read the estimate'}, including its terms, before you sign.
        {approval.deposit > 0 && <> After signing you can pay the {money(approval.deposit)} deposit online.</>}
      </p>
      <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="signer">Your full name</label>
      <input id="signer" className="w-full border rounded-lg px-3 py-2 mb-4" autoComplete="name"
        value={name} onChange={e => setName(e.target.value)} placeholder="First and last name" />
      <SignaturePad onChange={setSig} />
      <label className="flex gap-3 items-start mt-4 text-gray-800">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={agree} onChange={e => setAgree(e.target.checked)} />
        <span>
          I have read this estimate{total ? ` (${money(total)})` : ''} and its terms, and I accept it. I agree that
          typing my name and signing here is my signature.
        </span>
      </label>
      <button type="button" disabled={!ready} onClick={sign} data-testid="sign-approve"
        className="mt-4 bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg px-5 py-3">
        {busy ? 'Saving…' : 'Approve and sign'}
      </button>
      {error && <p className="text-red-700 mt-3">{error}</p>}
    </div>
  )
}
