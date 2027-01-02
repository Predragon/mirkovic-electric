// POST /api/c/<token>/photo — one photo from the customer's private page,
// already shrunk in their browser: {content_type, data (base64), caption?}.
// JM puts it straight into the job's Photos (routes/customer_links.py).
import { NOT_VALID, TOKEN_RE, callJM, json, limited } from '../../../_lib/gateway.js'

const MAX = 8 * 1024 * 1024
const PASS = new Set([400, 403, 413, 429])

export async function onRequestPost({ request, env, params }) {
  const token = String(params.token || '')
  if (await limited(env, request, 'linkphoto')) return json(429, { error: 'That is a lot of photos for one hour. Please wait a little, or text them to us.' })
  if (!TOKEN_RE.test(token)) return NOT_VALID()
  const text = await request.text()
  if (text.length > MAX) return json(413, { error: 'Photo too large' })
  let d
  try { d = JSON.parse(text) } catch { return json(400, { error: 'Bad request' }) }
  let res
  try {
    res = await callJM(env, '/api/gateway/c/photo', {
      token,
      content_type: String(d.content_type || ''),
      data: String(d.data || ''),
      caption: String(d.caption || '').slice(0, 80),
    }, 60000)
  } catch {
    return json(503, { error: 'We could not take the photo right now. Please try again soon.' })
  }
  if (res.status === 404) return NOT_VALID()
  const out = await res.json().catch(() => ({}))
  if (res.ok) return json(200, { ok: true, sent: out.sent, duplicate: !!out.duplicate })
  if (PASS.has(res.status)) return json(res.status, { error: out.error || 'Photo not taken' })
  return json(503, { error: 'We could not take the photo right now. Please try again soon.' })
}
