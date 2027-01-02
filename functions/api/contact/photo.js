// POST /api/contact/photo — one photo for a request sent a moment ago.
// The phone already shrank it (about 1600 px, ~300 KB). Body:
// { submission_id, content_type, data (base64), caption? }
import { SUB_RE, json, park, sendPhotoToJM } from '../../_lib/leads.js'

const MAX_PHOTOS = 8   // the most any JM form asks for (JM caps each form itself)
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic'])

export async function onRequestPost({ request, env }) {
  if (Number(request.headers.get('Content-Length') || 0) > 9_000_000) {
    return json(413, { success: false, error: 'Photo too large' })
  }
  let p
  try { p = await request.json() } catch { return json(400, { success: false, error: 'Bad request' }) }
  const sub = String(p.submission_id || '')
  if (!SUB_RE.test(sub) || !TYPES.has(p.content_type) || typeof p.data !== 'string' || !p.data) {
    return json(400, { success: false, error: 'Bad photo' })
  }
  // Only for a form sent in the last few hours, at most MAX_PHOTOS.
  const seen = env.LEADS && (await env.LEADS.get(`sub:${sub}`, 'json'))
  if (!seen || Date.now() - seen.at > 6 * 3600 * 1000) return json(404, { success: false, error: 'Request not found' })
  if (seen.photos >= MAX_PHOTOS) return json(429, { success: false, error: 'Too many photos' })
  const n = seen.photos + 1
  await park(env, `sub:${sub}`, { ...seen, photos: n })

  const photo = { submission_id: sub, content_type: p.content_type, data: p.data,
                  caption: typeof p.caption === 'string' ? p.caption.slice(0, 80) : '' }
  try {
    await sendPhotoToJM(env, photo)
  } catch (e) {
    console.log('photo → JM failed', e.message)
    if (e.final && !/Unknown submission/.test(e.message)) return json(400, { success: false, error: 'Photo not accepted' })
    await park(env, `ph:${sub}:${n}`, photo)   // JM picks it up with the lead
  }
  return json(200, { success: true })
}
