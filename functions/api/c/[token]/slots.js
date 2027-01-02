// GET /api/c/<token>/slots — open visit times for a customer's private link.
import { NOT_VALID, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

export async function onRequestGet({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'slots')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  try {
    const res = await callJM(env, '/api/gateway/c/slots', { token }, 15000)
    if (res.status === 404) return NOT_VALID()
    if (!res.ok) throw new Error(`JM ${res.status}`)
    return json(200, await res.json())
  } catch (e) {
    return json(503, { error: 'We could not load the open times right now. Please call or text (408) 900-2672.' })
  }
}
