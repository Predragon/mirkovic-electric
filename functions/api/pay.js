// POST /api/pay {invoice_number, zip, turnstile_token}: pay an invoice without
// a private link. JM checks the invoice number against the job's zip code and
// answers with the amount due and a Square payment page, or one "not found"
// for any miss, so the answer never says which part was wrong. Only the
// invoice number and the amount come back: no name, no address.
import { SQUARE_URL_RE, callJM, json, limited } from '../_lib/gateway.js'
import { verifyTurnstile } from '../_lib/leads.js'

const CALL = 'Please call or text (408) 900-2672.'

export async function onRequestPost({ request, env }) {
  if (await limited(env, request, 'pay')) return json(429, { error: `Too many tries. Please wait a few minutes. ${CALL}` })
  let body
  try { body = await request.json() } catch { return json(400, { error: 'Bad request' }) }
  if (typeof body.website === 'string' && body.website.trim()) return json(404, { error: 'Not found' })   // honeypot
  const invoice_number = typeof body.invoice_number === 'string' ? body.invoice_number.trim().slice(0, 40) : ''
  const zip = String(body.zip || '').replace(/\D/g, '').slice(0, 5)
  if (!invoice_number) return json(400, { error: 'Please enter the invoice number.' })
  if (zip.length !== 5) return json(400, { error: 'Please enter the 5-digit zip code of the job.' })
  const ip = request.headers.get('CF-Connecting-IP') || ''
  if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
    return json(403, { error: 'Please confirm you are not a robot and try again.' })
  }
  let res
  try {
    res = await callJM(env, '/api/gateway/pay', { invoice_number, zip })
  } catch {
    return json(503, { error: `We could not look up the invoice right now. Please try again soon. ${CALL}` })
  }
  const out = await res.json().catch(() => ({}))
  if (res.ok && SQUARE_URL_RE.test(out.url || '')) {
    return json(200, { invoice_number: out.invoice_number, due: out.due, url: out.url })
  }
  if (res.status === 404 || res.status === 429) return json(res.status, { error: out.error || `Not found. ${CALL}` })
  return json(503, { error: `We could not look up the invoice right now. Please try again soon. ${CALL}` })
}
