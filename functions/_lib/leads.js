// Shared by the Contact form functions (functions/api/contact/*).
//
// A form request goes to two places at once:
//   JM (app.mirkovicelectric.com)  → a Lead, signed with WEBSITE_LEAD_SECRET
//   HighLevel                      → contact upsert + note (texting stays there)
// If either is down the request waits in KV (binding LEADS) and is sent again:
// JM asks for waiting items every few minutes (/api/contact/pending), and
// each such call also retries HighLevel.
//
// Env: JM_URL, WEBSITE_LEAD_SECRET, CF_ACCESS_CLIENT_ID, CF_ACCESS_CLIENT_SECRET, TURNSTILE_SECRET, HL_TOKEN, HL_LOCATION_ID,
//      KV binding LEADS.

export const SUB_RE = /^[A-Za-z0-9_-]{8,64}$/
const WEEKS4 = 60 * 60 * 24 * 28

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

async function hmacHex(secret, text) {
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

// Is this request really from JM? Same scheme JM checks on its side:
// X-Lead-Timestamp + X-Lead-Signature = HMAC("<ts>.<body>").
export async function fromJM(request, env, body) {
  const ts = request.headers.get('X-Lead-Timestamp') || ''
  const sig = (request.headers.get('X-Lead-Signature') || '').toLowerCase()
  if (!env.WEBSITE_LEAD_SECRET || !/^\d+$/.test(ts)) return false
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false
  return safeEqual(sig, await hmacHex(env.WEBSITE_LEAD_SECRET, `${ts}.${body}`))
}

async function postJM(env, path, payload, ms = 10000) {
  if (!env.JM_URL || !env.WEBSITE_LEAD_SECRET) throw new Error('JM not configured')
  const body = JSON.stringify(payload)
  const ts = String(Math.floor(Date.now() / 1000))
  const res = await fetch(env.JM_URL.replace(/\/$/, '') + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Lead-Timestamp': ts,
      'X-Lead-Signature': await hmacHex(env.WEBSITE_LEAD_SECRET, `${ts}.${body}`),
      // Cloudflare Access service token, once app.mirkovicelectric.com is behind Access.
      ...(env.CF_ACCESS_CLIENT_ID && env.CF_ACCESS_CLIENT_SECRET ? {
        'CF-Access-Client-Id': env.CF_ACCESS_CLIENT_ID,
        'CF-Access-Client-Secret': env.CF_ACCESS_CLIENT_SECRET,
      } : {}),
    },
    body,
    signal: AbortSignal.timeout(ms),
  })
  const out = await res.json().catch(() => ({}))
  // 400/413 = JM refused the data itself; retrying won't help. Anything
  // else (401 key mismatch, 404 older JM, 5xx, down) waits and is retried.
  if (!res.ok) throw Object.assign(new Error(out.error || `JM ${res.status}`), { final: res.status === 400 || res.status === 413 })
  return out
}

export const sendLeadToJM = (env, lead) => postJM(env, '/api/leads/inbound', lead)
// Photos go to Drive on JM's side, which can take a while: wait longer.
export const sendPhotoToJM = (env, photo) => postJM(env, '/api/leads/inbound/photo', photo, 60000)

export async function sendLeadToHL(env, lead) {
  if (!env.HL_TOKEN || !env.HL_LOCATION_ID) throw new Error('HighLevel not configured')
  const h = {
    Authorization: `Bearer ${env.HL_TOKEN}`, Version: '2021-07-28',
    'Content-Type': 'application/json', Accept: 'application/json',
  }
  const [firstName, ...rest] = lead.name.split(/\s+/)
  const up = await fetch('https://services.leadconnectorhq.com/contacts/upsert', {
    method: 'POST', headers: h, signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      locationId: env.HL_LOCATION_ID, firstName, lastName: rest.join(' '),
      phone: lead.phone, email: lead.email || undefined,
      address1: lead.address || undefined, city: lead.city || undefined, state: 'CA',
      source: 'Website form',
    }),
  })
  const data = await up.json().catch(() => ({}))
  const id = data.contact && data.contact.id
  if (!up.ok || !id) throw new Error(`HighLevel ${up.status}`)
  // Add tags separately: upsert's tags field would replace a returning
  // customer's existing tags instead of adding to them.
  await fetch(`https://services.leadconnectorhq.com/contacts/${id}/tags`, {
    method: 'POST', headers: h,
    body: JSON.stringify({ tags: lead.sms_consent ? ['website form', 'sms opt-in'] : ['website form'] }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null)
  const note = [
    `Website form request`,
    lead.service && `Service needed: ${lead.service}`,
    lead.arrival_time && `Preferred arrival time: ${lead.arrival_time}`,
    lead.address && `Address: ${lead.address}, ${lead.city}`,
    lead.message && `Message: ${lead.message}`,
    `Text opt-in: ${lead.sms_consent ? `YES (website checkbox, ${new Date().toISOString()})` : 'no'}`,
  ].filter(Boolean).join('\n')
  await fetch(`https://services.leadconnectorhq.com/contacts/${id}/notes`, {
    method: 'POST', headers: h, body: JSON.stringify({ body: note }), signal: AbortSignal.timeout(10000),
  }).catch(() => null)
  return id
}

export async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return false
  const form = new FormData()
  form.append('secret', env.TURNSTILE_SECRET)
  form.append('response', token || '')
  if (ip) form.append('remoteip', ip)
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form })
  const out = await r.json().catch(() => ({}))
  return out.success === true
}

// ── waiting room (KV) ──────────────────────────────────────────────────────
// keys: sub:<id> (form seen, photo count) · jm:<id> (lead for JM)
//       hl:<id> (lead for HighLevel) · ph:<id>:<n> (photo for JM)

export async function park(env, key, value) {
  if (!env.LEADS) throw new Error('KV not bound')
  await env.LEADS.put(key, JSON.stringify(value), { expirationTtl: WEEKS4 })
}

export async function retryHighLevel(env, limit = 5) {
  if (!env.LEADS) return 0
  const { keys } = await env.LEADS.list({ prefix: 'hl:', limit })
  let sent = 0
  for (const { name } of keys) {
    const lead = await env.LEADS.get(name, 'json')
    if (!lead) continue
    try { await sendLeadToHL(env, lead); await env.LEADS.delete(name); sent++ } catch { /* next time */ }
  }
  return sent
}

// Where the visitor came from (lib/attribution.ts): short plain strings only.
// JM cleans it again (routes/lead_sources.py). Nothing personal is in it.
const CAME_FROM_KEYS = ['page', 'landing_page', 'referrer', 'click', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
export function cameFrom(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  for (const k of CAME_FROM_KEYS) {
    if (typeof raw[k] === 'string' && raw[k].trim()) out[k] = raw[k].trim().slice(0, 120)
  }
  return Object.keys(out).length ? out : undefined
}
