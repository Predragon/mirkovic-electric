// POST /api/c/<token>/deposit: the Square payment page for the deposit on a
// signed estimate. JM makes the Square link once and reuses it; the page then
// sends the customer to it. Square returns them to /paid.
import { NOT_VALID, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

export async function onRequestPost({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'approve')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  let res
  try {
    res = await callJM(env, '/api/gateway/c/deposit', { token })
  } catch {
    return json(503, { error: 'We could not open the payment page right now. Please try again soon.' })
  }
  if (res.status === 404) return NOT_VALID()
  const out = await res.json().catch(() => ({}))
  if (res.ok && /^https:\/\/([a-z0-9-]+\.)*(square\.link|square\.site|squareup\.com|squareupsandbox\.com)\//.test(out.url || '')) {
    return json(200, { url: out.url })
  }
  if (res.status === 409) return json(409, { error: out.error || 'Nothing to pay' })
  return json(503, { error: 'We could not open the payment page right now. Please try again soon.' })
}
