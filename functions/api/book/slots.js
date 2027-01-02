// GET /api/book/slots — open visit times from Lenny's JM calendar.
// Only free times leave JM: no names, places or what the other visits are.
import { callJM, json, limited } from '../../_lib/gateway.js'

export async function onRequestGet({ request, env }) {
  if (await limited(env, request, 'slots')) return json(429, { error: 'Too many tries. Please wait a minute.' })
  try {
    const res = await callJM(env, '/api/gateway/book/slots', {}, 15000)
    if (!res.ok) throw new Error(`JM ${res.status}`)
    return json(200, await res.json())
  } catch (e) {
    console.log('book slots failed', e.message)
    return json(503, { error: 'We could not load the open times right now. Please call or text (408) 900-2672.' })
  }
}
