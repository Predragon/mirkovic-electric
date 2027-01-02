// Before each build: get the publish feed JM sent (functions/api/feed.js)
// and save it as lib/feed.json. If it can't be fetched, the copy in the repo
// stays, so a build never fails because JM or the feed is away.
import { writeFileSync } from 'node:fs'

const url = process.env.FEED_URL || 'https://mirkovicelectric.com/api/feed'
try {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const feed = await res.json()
  if (feed?.version !== 1) throw new Error('unknown feed version')
  writeFileSync(new URL('../lib/feed.json', import.meta.url), JSON.stringify(feed, null, 2) + '\n')
  console.log(`feed: saved from ${url}`)
} catch (e) {
  console.log(`feed: kept the repo copy (${e.message})`)
}
