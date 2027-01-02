// GET /api/c/<token>/pdf — the estimate PDF for a customer's private link.
import { NOT_VALID, PRIVATE_HEADERS, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

export async function onRequestGet({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'pdf')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  let res
  try {
    res = await callJM(env, '/api/gateway/c/pdf', { token }, 30000)
  } catch {
    return json(503, { error: 'We could not load the PDF right now.' })
  }
  if (!res.ok || !(res.headers.get('Content-Type') || '').includes('application/pdf')) {
    return res.status === 404 ? json(404, { error: 'No PDF yet.' }) : json(503, { error: 'We could not load the PDF right now.' })
  }
  return new Response(res.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': res.headers.get('Content-Disposition') || 'inline; filename="Estimate.pdf"',
      ...PRIVATE_HEADERS,
    },
  })
}
