// Where this visitor came from, kept in their own browser (localStorage) so a
// form, booking or Call tap can say which page, ad or site brought them.
// Nothing personal: the page path, the sending site's host, UTM tags, and
// which kind of ad click it was (never the click id itself).
// JM turns it into a source name (routes/lead_sources.py).

const KEY = 'me_came_from'
const DAYS = 30
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const
const CLICKS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'] as const

export type CameFrom = Partial<Record<(typeof UTM)[number], string>> & {
  landing_page?: string; referrer?: string; click?: string; at?: number
}

// The private customer page keeps its token out of anything we log.
export function cleanPath(p: string): string {
  const path = (p || '/').split('?')[0].split('#')[0].slice(0, 120)
  return path === '/c' || path.startsWith('/c/') ? '/c' : path
}

function refHost(): string {
  try {
    const h = new URL(document.referrer).hostname.replace(/^www\./, '')
    return h === location.hostname.replace(/^www\./, '') ? '' : h
  } catch { return '' }
}

function load(): CameFrom | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    return v && Date.now() - (v.at || 0) < DAYS * 86400000 ? v : null
  } catch { return null }
}

// On each page view: a visit with UTM tags, an ad click or another site as
// referrer replaces what was kept (last real source wins); a plain visit
// (typed in, bookmark, moving between our own pages) keeps the earlier one.
export function captureVisit(): void {
  if (typeof window === 'undefined') return
  const q = new URLSearchParams(location.search)
  const now: CameFrom = { landing_page: cleanPath(location.pathname), at: Date.now() }
  for (const k of UTM) { const v = q.get(k); if (v) now[k] = v.slice(0, 80) }
  const click = CLICKS.find(k => q.get(k))
  if (click) now.click = click
  const ref = refHost()
  if (ref) now.referrer = ref
  const real = UTM.some(k => now[k]) || !!click || !!ref
  const kept = load()
  if (real || !kept) {
    try { localStorage.setItem(KEY, JSON.stringify(now)) } catch { /* private mode */ }
  }
}

// What to send along with a form, booking or Call tap.
export function cameFrom(): CameFrom & { page: string } {
  const kept = typeof window === 'undefined' ? null : load()
  const { at: _at, ...rest } = kept || {}
  return { ...rest, page: typeof window === 'undefined' ? '' : cleanPath(location.pathname) }
}
