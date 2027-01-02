// POST /api/call-tap — someone tapped a Call link on the site.
// Body: {page, landing_page, referrer, utm_*, click} from lib/attribution.ts.
// Nothing personal goes to JM: no IP, no phone, no ids. JM keeps the time it
// arrived and pairs it with the call that follows (website_calls.py).
// Always answers 204: a beacon never waits and never shows an error.
import { callJM, limited } from '../_lib/gateway.js'

const KEYS = ['page', 'landing_page', 'referrer', 'click', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function onRequestPost({ request, env, waitUntil }) {
  if (await limited(env, request, 'tap')) return done()
  let body = {}
  try { body = JSON.parse((await request.text()).slice(0, 4000)) } catch { return done() }
  if (!body || typeof body !== 'object') return done()
  const tap = {}
  for (const k of KEYS) {
    if (typeof body[k] === 'string' && body[k].trim()) tap[k] = body[k].trim().slice(0, 120)
  }
  const send = callJM(env, '/api/gateway/call-tap', tap, 10000)
    .then(r => { if (!r.ok) console.log('call tap → JM', r.status) })
    .catch(e => console.log('call tap → JM failed', e.message))
  if (waitUntil) waitUntil(send); else await send
  return done()
}
