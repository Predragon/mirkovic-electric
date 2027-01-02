// POST /api/c/<token>/book {slot, sms_consent} — book a visit from a private link.
import { NOT_VALID, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

export async function onRequestPost({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'book')) return json(429, { error: 'Too many tries. Please wait a few minutes.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  let body
  try { body = await request.json() } catch { return json(400, { error: 'Bad request' }) }
  const slot = typeof body.slot === 'string' ? body.slot.slice(0, 16) : ''
  let res, out
  try {
    res = await callJM(env, '/api/gateway/c/book', { token, slot, sms_consent: body.sms_consent === true })
    out = await res.json().catch(() => ({}))
  } catch {
    return json(503, { error: 'We could not book the visit right now. Please call or text (408) 900-2672.' })
  }
  if (res.status === 404) return NOT_VALID()
  if (!res.ok) return json(res.status === 409 || res.status === 400 ? res.status : 503,
    { error: out.error || 'We could not book the visit right now. Please call or text (408) 900-2672.', taken: !!out.taken })
  return json(200, { ok: true, visit: out.visit, already: !!out.already, texts: !!out.texts })
}
