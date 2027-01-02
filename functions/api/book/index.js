// POST /api/book — a customer books a visit on an open time.
// JM makes the lead (source "booking") and its appointment, after checking the
// time is still open. HighLevel gets the contact and a note, like the Contact form.
// Booking needs JM to answer: nothing waits in KV, the customer is told to call.
import { callJM, json, limited } from '../../_lib/gateway.js'
import { SUB_RE, cameFrom, sendLeadToHL, verifyTurnstile } from '../../_lib/leads.js'

const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '')
const SLOT_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/
const CALL = 'Please call or text (408) 900-2672.'

function usPhone(v) {
  let d = String(v || '').replace(/\D/g, '')
  if (d.length === 11 && d[0] === '1') d = d.slice(1)
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (await limited(env, request, 'book')) return json(429, { error: 'Too many tries. Please wait a few minutes.' })
  let body
  try { body = await request.json() } catch { return json(400, { error: 'Bad request' }) }
  if (clean(body.website, 200)) return json(200, { ok: true, visit: null })   // honeypot
  const ip = request.headers.get('CF-Connecting-IP') || ''
  if (!(await verifyTurnstile(env, body.turnstile_token, ip))) {
    return json(403, { error: 'Please confirm you are not a robot and try again.' })
  }
  const lead = {
    submission_id: SUB_RE.test(body.submission_id || '') ? body.submission_id : crypto.randomUUID(),
    source: 'booking',
    slot: clean(body.slot, 16),
    name: clean(body.name, 120),
    phone: usPhone(clean(body.phone, 30)),
    email: clean(body.email, 254).toLowerCase(),
    address: clean(body.address, 160),
    city: clean(body.city, 60),
    zip: clean(body.zip, 10),
    service: clean(body.service, 200),
    sms_consent: body.sms_consent === true,
    message: typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '',
    attribution: cameFrom(body.attribution),
  }
  const errors = []
  if (!SLOT_RE.test(lead.slot)) errors.push('Please pick a time')
  if (lead.name.length < 2) errors.push('Name is required')
  if (!lead.phone) errors.push('Please enter a 10-digit phone number')
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) errors.push('Email looks wrong')
  if (!lead.address || !lead.city) errors.push('Please give the address for the visit')
  if (errors.length) return json(400, { error: errors.join('. '), errors })

  let res, out
  try {
    res = await callJM(env, '/api/gateway/book', lead)
    out = await res.json().catch(() => ({}))
  } catch (e) {
    console.log('booking → JM failed', e.message)
    return json(503, { error: `We could not book the visit right now. ${CALL}` })
  }
  if (res.status === 409) return json(409, { error: out.error || `That time is not open any more. ${CALL}`, taken: !!out.taken })
  if (!res.ok) return json(res.status === 400 ? 400 : 503, { error: out.error || `We could not book the visit right now. ${CALL}` })
  if (!out.already) {
    const note = { ...lead, service: lead.service || 'Estimate visit',
                   message: [`Booked online: ${out.visit?.label || lead.slot}`, lead.message].filter(Boolean).join('\n') }
    waitUntil(sendLeadToHL(env, note).catch(e => console.log('booking → HighLevel failed', e.message)))
  }
  return json(200, { ok: true, visit: out.visit, already: !!out.already, texts: !!out.texts })
}
