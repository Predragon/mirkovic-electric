// POST /api/c/<token>/approve: the customer signs and accepts the estimate
// on their private page: {name, signature (PNG data URL), agree: true}.
// JM keeps the signature, their IP and browser, and the PDF's fingerprint
// (routes/estimate_approval.py).
import { NOT_VALID, TOKEN_RE, callJM, clientIp, json, limited } from '../../../_lib/gateway.js'

const MAX = 450 * 1024
const PASS = new Set([400, 409])

export async function onRequestPost({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'approve')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  const text = await request.text()
  if (text.length > MAX) return json(413, { error: 'Signature too large. Please clear it and sign again.' })
  let d
  try { d = JSON.parse(text) } catch { return json(400, { error: 'Bad request' }) }
  let res
  try {
    res = await callJM(env, '/api/gateway/c/approve', {
      token,
      name: String(d.name || '').slice(0, 80),
      signature: String(d.signature || ''),
      agree: d.agree === true,
      ip: clientIp(request),
      ua: (request.headers.get('User-Agent') || '').slice(0, 300),
    })
  } catch {
    return json(503, { error: 'We could not save your signature right now. Please try again soon.' })
  }
  if (res.status === 404) return NOT_VALID()
  const out = await res.json().catch(() => ({}))
  if (res.ok) return json(200, { ok: true, deposit: out.deposit ?? null })
  if (PASS.has(res.status)) return json(res.status, { error: out.error || 'Not saved' })
  return json(503, { error: 'We could not save your signature right now. Please try again soon.' })
}
