// POST /api/contact/pending — JM asks for requests that waited while it was down.
// Signed by JM. Body {} → { items: [{key, kind: 'lead'|'photo', data}] }.
// JM saves them, then calls /api/contact/ack with the keys it has.
// Every call also retries HighLevel for requests it missed.
import { fromJM, json, retryHighLevel } from '../../_lib/leads.js'

export async function onRequestPost({ request, env }) {
  const body = await request.text()
  if (!(await fromJM(request, env, body))) return json(401, { error: 'Not allowed' })
  const hl = await retryHighLevel(env)
  const items = []
  if (env.LEADS) {
    // Leads before their photos, so JM knows the request when the photo comes.
    for (const [prefix, kind, limit] of [['jm:', 'lead', 20], ['ph:', 'photo', 5]]) {
      const { keys } = await env.LEADS.list({ prefix, limit })
      for (const { name } of keys) {
        const data = await env.LEADS.get(name, 'json')
        if (data) items.push({ key: name, kind, data })
      }
    }
  }
  return json(200, { items, highlevel_retried: hl })
}
