'use client'
// "Rather pick a time yourself?" Shown only while Lenny has online booking on
// and there are open times.
import { useEffect, useState } from 'react'

export default function BookLink() {
  const [first, setFirst] = useState('')
  useEffect(() => {
    fetch('/api/book/slots', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.on && d.days?.length) setFirst(`${d.days[0].label}, ${d.days[0].times[0].label}`) })
      .catch(() => {})
  }, [])
  if (!first) return null
  return (
    <a href="/book/" data-testid="book-link"
       className="flex items-center justify-between gap-3 rounded-lg border-2 border-accent-500 bg-accent-50 px-4 py-3 mb-6 text-navy-900 hover:bg-accent-100">
      <span><span className="block font-semibold">Rather pick a time yourself?</span>
        <span className="block text-sm text-gray-600">Book a visit online. Next open: {first}</span></span>
      <span className="text-accent-600 font-bold text-xl" aria-hidden="true">→</span>
    </a>
  )
}
