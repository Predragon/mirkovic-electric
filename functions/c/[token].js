// /c/<token> — a customer's private page. Every token is served the same
// static page (app/c/page.tsx), which loads its data from /api/c/<token>.
// Never cached, never indexed, no referrer.
import { PRIVATE_HEADERS } from '../_lib/gateway.js'

export async function onRequestGet({ request, env }) {
  const page = await env.ASSETS.fetch(new URL('/c/', request.url))
  const headers = new Headers(page.headers)
  for (const [k, v] of Object.entries(PRIVATE_HEADERS)) headers.set(k, v)
  return new Response(page.body, { status: page.status === 200 ? 200 : page.status, headers })
}
