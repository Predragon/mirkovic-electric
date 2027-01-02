'use client'
// Keeps where the visitor came from (lib/attribution.ts) and logs each tap on
// a Call link (time, page, source; nothing personal) so JM can match it to
// the call that follows (website_calls.py).
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { cameFrom, captureVisit } from '@/lib/attribution'

export default function SiteTracker(): null {
  const path = usePathname()
  useEffect(() => { captureVisit() }, [path])
  useEffect(() => {
    let last = 0
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="tel:"]')
      if (!a || Date.now() - last < 3000) return   // one tap, not a double tap
      last = Date.now()
      const body = JSON.stringify(cameFrom())
      try {
        if (!navigator.sendBeacon?.('/api/call-tap', new Blob([body], { type: 'application/json' }))) {
          fetch('/api/call-tap', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
        }
      } catch { /* never get in the way of the call */ }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
  return null
}
