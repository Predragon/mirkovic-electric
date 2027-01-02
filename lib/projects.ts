// Project posts, gallery and "recent jobs near you", from the JM feed (lib/feed.ts).
import { FEED, type City, type Post } from './feed'

export const SITE = 'https://mirkovicelectric.com'
// A city gets its own page once it has this many paid jobs, or any post.
const CITY_PAGE_MIN = 3

export const posts = (): Post[] => (FEED.posts || []).filter(p => p.slug && p.photos?.length)
export const postBySlug = (slug: string) => posts().find(p => p.slug === slug)
export const cities = (): City[] => FEED.cities || []
export const citySlug = (city: string) => city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const postsIn = (city: string) => posts().filter(p => citySlug(p.city) === citySlug(city))

export function cityPages(): City[] {
  const withPosts = new Set(posts().map(p => citySlug(p.city)))
  const out = cities().filter(c => c.jobs >= CITY_PAGE_MIN || withPosts.has(c.slug))
  // a city with a post but no paid-job count yet (rare) still gets a page
  for (const p of posts()) {
    const s = citySlug(p.city)
    if (p.city && !out.some(c => c.slug === s)) out.push({ city: p.city, slug: s, jobs: 0, kinds: {} })
  }
  return out
}
export const cityBySlug = (slug: string) => cityPages().find(c => c.slug === slug)
export const totalJobs = () => cities().reduce((n, c) => n + c.jobs, 0)

export const monthYear = (d: string) =>
  d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : ''

const PLURAL: Record<string, string> = {
  'EV charger': 'EV charger', 'Panel upgrade': 'panel upgrade', 'Subpanel': 'subpanel',
}
export function kindsLine(kinds: Record<string, number>) {
  return Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => {
    if (PLURAL[k]) return `${n} ${PLURAL[k]}${n === 1 ? '' : 's'}`
    return `${n} ${k === 'Electrical' ? 'other electrical' : k.toLowerCase()}`
  }).join(', ')
}
