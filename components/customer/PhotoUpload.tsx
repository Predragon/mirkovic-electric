'use client'
// "Send us photos" on a customer's private page (/c/<token>). Each photo is
// shrunk in the browser, then sent one at a time through the gateway
// (functions/api/c/[token]/photo.js) straight into the job in JM.
import { useRef, useState } from 'react'

const MAX_SIDE = 2000

async function shrink(file: File): Promise<{ data: string; type: string }> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', 0.8)
    return { data: url.slice(url.indexOf(',') + 1), type: 'image/jpeg' }
  } catch {
    if (file.size > 5.5 * 1024 * 1024) throw new Error('This photo is too large')
    const buf = new Uint8Array(await file.arrayBuffer())
    let bin = ''
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...Array.from(buf.subarray(i, i + 0x8000)))
    return { data: btoa(bin), type: file.type || 'image/jpeg' }
  }
}

export default function PhotoUpload({ token, sent, max }: { token: string; sent: number; max: number }) {
  const input = useRef<HTMLInputElement>(null)
  const [count, setCount] = useState(sent)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  async function send(files: FileList | null) {
    if (!files?.length) return
    setError('')
    const list = Array.from(files).slice(0, Math.max(0, max - count))
    let done = 0
    for (let i = 0; i < list.length; i++) {
      setBusy(`Sending photo ${i + 1} of ${list.length}…`)
      try {
        const { data, type } = await shrink(list[i])
        const r = await fetch(`/api/c/${encodeURIComponent(token)}/photo`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content_type: type, data, caption: note }),
        })
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'The photo was not sent.')
        if (typeof d.sent === 'number') setCount(d.sent)
        done++
      } catch (e) {
        setError((e as Error).message)
        break
      }
    }
    setBusy(done ? `Thank you, ${done} photo${done === 1 ? '' : 's'} sent.` : '')
    if (input.current) input.current.value = ''
  }

  return (
    <div className="border rounded-xl p-4 mb-6" data-testid="photo-upload">
      <p className="text-lg font-semibold text-gray-900 mb-1">Send us photos</p>
      <p className="text-sm text-gray-600 mb-3">
        Your panel, the meter, where you want the charger, anything that helps. They go straight to your job file.
      </p>
      <input className="w-full border rounded-lg px-3 py-2 mb-3 text-gray-900" placeholder="What is in the photos? (optional)"
             maxLength={80} value={note} onChange={e => setNote(e.target.value)} />
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={e => send(e.target.files)} />
      <button type="button" disabled={!!busy && busy.startsWith('Sending') || count >= max}
              className="bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-lg px-5 py-3"
              onClick={() => input.current?.click()}>
        Choose photos
      </button>
      {busy && <p className="text-sm text-gray-700 mt-3" aria-live="polite">{busy}</p>}
      {error && <p className="text-sm text-red-700 mt-3" role="alert">{error}</p>}
      {count > 0 && <p className="text-xs text-gray-500 mt-2">{count} photo{count === 1 ? '' : 's'} received so far.</p>}
    </div>
  )
}
