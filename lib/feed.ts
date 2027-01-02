// What JM publishes for the site (routes/publish_feed.py → functions/api/feed.js),
// saved at build time by scripts/fetch-feed.mjs. Public fields only.
import feed from './feed.json'

export type Feed = {
  version: 1
  company: null | {
    name: string; tagline: string; phone: string; phone_e164: string; email: string
    website_url: string; city: string; service_area: string
    license: { number: string; since: number; general_liability: string; labor_warranty: string }
  }
  services: { name: string; slug: string; summary: string }[]
  forms: Record<string, boolean>
  rating: null | { value: number; count: number; source: string }
  posts: { id: number; title: string; city: string; body: string; date: string }[]
}

export const FEED = feed as Feed
