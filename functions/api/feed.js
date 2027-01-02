// The publish feed from JM (routes/publish_feed.py).
//   POST /api/feed  signed by JM → kept in KV (LEADS, key "feed:current")
//   GET  /api/feed  the current feed, public (the site build reads it)
// The feed only ever holds public fields: JM strips everything else.
import { json, signedByJM } from '../_lib/gateway.js'

const KEY = 'feed:current'
const MAX = 512 * 1024

export async function onRequestPost({ request, env }) {
  const body = await request.text()
  if (body.length > MAX) return json(413, { error: 'Too big' })
  if (!(await signedByJM(request, env, body))) return json(401, { error: 'Bad signature' })
  let feed
  try { feed = JSON.parse(body) } catch { return json(400, { error: 'Bad JSON' }) }
  if (!feed || feed.version !== 1) return json(400, { error: 'Unknown feed version' })
  if (!env.LEADS) return json(503, { error: 'KV not bound' })
  await env.LEADS.put(KEY, JSON.stringify({ ...feed, received_at: new Date().toISOString() }))
  return json(200, { ok: true })
}

export async function onRequestGet({ env }) {
  const feed = env.LEADS ? await env.LEADS.get(KEY) : null
  if (!feed) return json(404, { error: 'No feed yet' })
  return new Response(feed, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' },
  })
}
