// Project post photos from JM (routes/project_posts.py), signed like the feed.
//   POST {name, content_type: "image/jpeg", data (base64)}  → R2 projects/<name>
//   POST {delete: [names]}                                   → removed from R2
// JM already re-made each photo (no EXIF/GPS) under a random name. They are
// served from the public R2 domain (R2_PUBLIC_URL, media.mirkovicelectric.com).
import { json, signedByJM } from '../../_lib/gateway.js'

const NAME = /^[a-f0-9]{16}(_t)?\.jpg$/
const MAX = 6 * 1024 * 1024

export async function onRequestPost({ request, env }) {
  const body = await request.text()
  if (body.length > MAX) return json(413, { error: 'Too big' })
  if (!(await signedByJM(request, env, body))) return json(401, { error: 'Bad signature' })
  if (!env.R2_BUCKET) return json(503, { error: 'R2 not bound' })
  let d
  try { d = JSON.parse(body) } catch { return json(400, { error: 'Bad JSON' }) }
  if (Array.isArray(d.delete)) {
    const names = d.delete.filter(n => NAME.test(String(n))).slice(0, 100)
    if (names.length) await env.R2_BUCKET.delete(names.map(n => `projects/${n}`))
    return json(200, { ok: true, deleted: names.length })
  }
  if (!NAME.test(String(d.name)) || d.content_type !== 'image/jpeg') return json(400, { error: 'Bad name or type' })
  let bytes
  try { bytes = Uint8Array.from(atob(String(d.data || '')), c => c.charCodeAt(0)) } catch { return json(400, { error: 'Bad data' }) }
  if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return json(400, { error: 'Not a JPEG' })
  await env.R2_BUCKET.put(`projects/${d.name}`, bytes, {
    httpMetadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000, immutable' },
  })
  return json(200, { ok: true })
}
