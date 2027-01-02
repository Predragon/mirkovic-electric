// POST /api/c/<token>/pay {invoice_number}: the Square payment page for one of
// the job's open invoices, from the customer's private page. JM works out the
// amount (never more than the job still owes) and reuses the Square link.
import { NOT_VALID, SQUARE_URL_RE, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

export async function onRequestPost({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'approve')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  let body
  try { body = await request.json() } catch { return json(400, { error: 'Bad request' }) }
  const invoice_number = typeof body.invoice_number === 'string' ? body.invoice_number.trim().slice(0, 40) : ''
  if (!invoice_number) return json(400, { error: 'Bad request' })
  let res
  try {
    res = await callJM(env, '/api/gateway/c/pay', { token, invoice_number })
  } catch {
    return json(503, { error: 'We could not open the payment page right now. Please try again soon.' })
  }
  if (res.status === 404) return NOT_VALID()
  const out = await res.json().catch(() => ({}))
  if (res.ok && SQUARE_URL_RE.test(out.url || '')) return json(200, { url: out.url, due: out.due })
  if (res.status === 409) return json(409, { error: out.error || 'Nothing to pay' })
  return json(503, { error: 'We could not open the payment page right now. Please try again soon.' })
}
