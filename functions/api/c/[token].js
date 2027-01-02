// GET /api/c/<token> — what a customer's private link shows (from JM).
import { NOT_VALID, TOKEN_RE, callJM, json, limited } from '../../_lib/gateway.js'

export async function onRequestGet({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'link')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  let res
  try {
    res = await callJM(env, '/api/gateway/c', { token })
  } catch {
    return json(503, { error: 'We could not load this page right now. Please try again soon.' })
  }
  if (res.status === 404) return NOT_VALID()
  if (!res.ok) return json(503, { error: 'We could not load this page right now. Please try again soon.' })
  return json(200, await res.json())
}
