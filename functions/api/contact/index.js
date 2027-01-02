// POST /api/contact — the website Contact form.
// Sends the request to JM (as a Lead) and to HighLevel at the same time.
// The customer gets "thanks" as soon as one of them, or the waiting room, has it.
import {
  SUB_RE, cameFrom, json, park, sendLeadToHL, sendLeadToJM, verifyTurnstile,
} from '../../_lib/leads.js'

const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '')

export async function onRequestPost({ request, env }) {
  let body
  try { body = await request.json() } catch { return json(400, { success: false, error: 'Bad request' }) }

  // Bots fill every field; people never see this one.
  if (clean(body.website, 200)) return json(200, { success: true })

  const ip = request.headers.get('CF-Connecting-IP') || ''
  if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
    return json(403, { success: false, error: 'Please confirm you are not a robot and try again.' })
  }

  const lead = {
    submission_id: SUB_RE.test(body.submission_id || '') ? body.submission_id : crypto.randomUUID(),
    source: 'website',
    name: clean(body.name, 120),
    phone: usPhone(clean(body.phone, 30)),
    email: clean(body.email, 254).toLowerCase(),
    address: clean(body.address, 160),
    city: clean(body.city, 60),
    service: clean(body.service, 200),
    arrival_time: clean(body.arrival_time, 120),
    sms_consent: body.sms_consent === true,
    message: typeof body.message === 'string' ? body.message.trim().slice(0, 3000) : '',
    attribution: cameFrom(body.attribution),
  }
  // Forms set up in JM (contact, ev_quote): JM checks the answers against its own copy.
  const form = ['contact', 'ev_quote'].includes(body.form) ? body.form : ''
  if (form) {
    lead.form = form
    lead.answers = answers(body.answers)
    const r = body.shown_range
    if (Array.isArray(r) && r.length === 2 && r.every(n => Number.isInteger(n) && n >= 0 && n < 1e6)) lead.shown_range = r
  }
  const errors = []
  if (lead.name.length < 2) errors.push('Name is required')
  if (!lead.phone) errors.push('Please enter a 10-digit phone number')
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) errors.push('Email looks wrong')
  if (errors.length) return json(400, { success: false, error: errors.join('. '), errors })

  const sub = lead.submission_id
  const [jm, hl] = await Promise.allSettled([sendLeadToJM(env, lead), sendLeadToHL(env, lead)])
  let parked = 0
  try {
    await park(env, `sub:${sub}`, { photos: 0, at: Date.now() })
    if (jm.status === 'rejected' && !jm.reason.final) { await park(env, `jm:${sub}`, lead); parked++ }
    if (hl.status === 'rejected') { await park(env, `hl:${sub}`, lead); parked++ }
  } catch (e) {
    console.log('lead waiting room failed', e.message)
  }
  if (jm.status === 'rejected') console.log('lead → JM failed', jm.reason.message)
  if (hl.status === 'rejected') console.log('lead → HighLevel failed', hl.reason.message)

  const delivered = jm.status === 'fulfilled' || hl.status === 'fulfilled'
  if (!delivered && !parked) {
    return json(502, { success: false, error: 'We could not send your request. Please call or text (408) 900-2672.' })
  }
  return json(200, { success: true, submission_id: sub })
}

// {key: 'value'} with short keys and values, at most 30.
function answers(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [k, v] of Object.entries(raw).slice(0, 30)) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(k)) continue
    if (typeof v === 'boolean') out[k] = v
    else if (typeof v === 'string' || typeof v === 'number') out[k] = clean(String(v), 300)
  }
  return out
}

// US phone as (408) 555-1234, or '' when it is not 10 digits (a leading 1 is allowed).
function usPhone(v) {
  let d = String(v || '').replace(/\D/g, '')
  if (d.length === 11 && d[0] === '1') d = d.slice(1)
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''
}
