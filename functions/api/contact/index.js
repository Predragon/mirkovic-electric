// POST /api/contact — the website Contact form.
// Sends the request to JM (as a Lead) and to HighLevel at the same time.
// The customer gets "thanks" as soon as one of them, or the waiting room, has it.
import {
  SUB_RE, json, park, sendLeadToHL, sendLeadToJM, verifyTurnstile,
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

// US phone as (408) 555-1234, or '' when it is not 10 digits (a leading 1 is allowed).
function usPhone(v) {
  let d = String(v || '').replace(/\D/g, '')
  if (d.length === 11 && d[0] === '1') d = d.slice(1)
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''
}
