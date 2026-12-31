// POST /api/contact/ack — JM has saved these waiting items; forget them.
// Signed by JM. Body { keys: ["jm:…", "ph:…"] }.
import { fromJM, json } from '../../_lib/leads.js'

export async function onRequestPost({ request, env }) {
  const body = await request.text()
  if (!(await fromJM(request, env, body))) return json(401, { error: 'Not allowed' })
  let keys = []
  try { keys = JSON.parse(body).keys || [] } catch { return json(400, { error: 'Bad request' }) }
  const ok = keys.filter(k => typeof k === 'string' && /^(jm|ph):[A-Za-z0-9_:-]{8,80}$/.test(k)).slice(0, 50)
  await Promise.all(ok.map(k => env.LEADS.delete(k)))
  return json(200, { deleted: ok.length })
}
