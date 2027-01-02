// The public gateway in front of JM (app.mirkovicelectric.com).
//
// Customers only ever reach these site Functions. Each one checks a per-IP
// rate limit (and Turnstile where a form is involved), then calls one of a
// short list of JM paths, signed with WEBSITE_GATEWAY_SECRET:
//   X-Gateway-Timestamp + X-Gateway-Signature = hex HMAC-SHA256("<ts>.<body>")
// JM refuses anything unsigned or older than 5 minutes (routes/customer_links.py).
//
// When app.mirkovicelectric.com sits behind Cloudflare Access, the call also
// carries an Access service token (CF_ACCESS_CLIENT_ID / CF_ACCESS_CLIENT_SECRET).
//
// Env: JM_URL, WEBSITE_GATEWAY_SECRET, CF_ACCESS_CLIENT_ID, CF_ACCESS_CLIENT_SECRET,
//      KV binding LEADS (rate-limit counters, keys "rl:..."; the feed, key "feed:current"),
//      R2 binding R2_BUCKET (project post photos, under projects/).

export const TOKEN_RE = /^[A-Za-z0-9_-]{40,64}$/

// Only these JM paths can be reached through the gateway.
const JM_PATHS = new Set(['/api/gateway/c', '/api/gateway/c/pdf', '/api/gateway/c/photo',
  '/api/gateway/c/approve', '/api/gateway/c/deposit',
  '/api/gateway/book/slots', '/api/gateway/book', '/api/gateway/c/slots', '/api/gateway/c/book',
  '/api/gateway/c/pay', '/api/gateway/pay', '/api/gateway/call-tap'])

export const PRIVATE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
}

export function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...PRIVATE_HEADERS, ...extra },
  })
}

export async function hmacHex(secret, text) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text))
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

// Is this request really from JM (e.g. a feed push)?
export async function signedByJM(request, env, body) {
  const ts = request.headers.get('X-Gateway-Timestamp') || ''
  const sig = (request.headers.get('X-Gateway-Signature') || '').toLowerCase()
  if (!env.WEBSITE_GATEWAY_SECRET || !/^\d+$/.test(ts)) return false
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false
  return safeEqual(sig, await hmacHex(env.WEBSITE_GATEWAY_SECRET, `${ts}.${body}`))
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown'
}

// Per-IP fixed-window counter in KV. KV is eventually consistent, so this is
// a brake on abuse, not an exact count. Returns true when the call may go on.
export async function rateOk(env, bucket, ip, limit, windowSec) {
  if (!env.LEADS) return true
  const slot = Math.floor(Date.now() / 1000 / windowSec)
  const key = `rl:${bucket}:${ip}:${slot}`
  const n = Number((await env.LEADS.get(key)) || 0)
  if (n >= limit) return false
  await env.LEADS.put(key, String(n + 1), { expirationTtl: Math.max(60, windowSec * 2) })
  return true
}

export const LIMITS = {
  link: [30, 60],        // link page data: 30 a minute
  pdf: [10, 60],         // PDF downloads: 10 a minute
  form: [5, 60],         // form posts: 5 a minute
  upload: [10, 3600],    // photo uploads: 10 an hour
  linkphoto: [40, 3600], // photos from a customer's private page: 40 an hour
  approve: [5, 60],      // signing / opening the deposit payment: 5 a minute
  slots: [30, 60],       // open visit times: 30 a minute
  book: [5, 600],        // booking a visit: 5 in 10 minutes
  pay: [6, 600],         // invoice lookups on /pay: 6 in 10 minutes
  tap: [10, 600],        // Call-button taps logged: 10 in 10 minutes
}

// A Square checkout address, and nothing else, may be handed to the browser.
export const SQUARE_URL_RE = /^https:\/\/([a-z0-9-]+\.)*(square\.link|square\.site|squareup\.com|squareupsandbox\.com)\//

export async function limited(env, request, bucket) {
  const [limit, win] = LIMITS[bucket]
  return !(await rateOk(env, bucket, clientIp(request), limit, win))
}

// Signed call to JM. Returns the fetch Response.
export async function callJM(env, path, payload, ms = 25000) {
  if (!JM_PATHS.has(path)) throw new Error('path not allowed')
  if (!env.JM_URL || !env.WEBSITE_GATEWAY_SECRET) throw new Error('JM not configured')
  const body = JSON.stringify(payload)
  const ts = String(Math.floor(Date.now() / 1000))
  const headers = {
    'Content-Type': 'application/json',
    'X-Gateway-Timestamp': ts,
    'X-Gateway-Signature': await hmacHex(env.WEBSITE_GATEWAY_SECRET, `${ts}.${body}`),
  }
  if (env.CF_ACCESS_CLIENT_ID && env.CF_ACCESS_CLIENT_SECRET) {
    headers['CF-Access-Client-Id'] = env.CF_ACCESS_CLIENT_ID
    headers['CF-Access-Client-Secret'] = env.CF_ACCESS_CLIENT_SECRET
  }
  return fetch(env.JM_URL.replace(/\/$/, '') + path, {
    method: 'POST', headers, body, signal: AbortSignal.timeout(ms),
  })
}

export const NOT_VALID = () => json(404, { error: 'This link is not valid any more. Please ask Mirkovic Electric for a new one.' })
