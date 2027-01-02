'use client'
// A customer's private page. functions/c/[token].js serves this same page for
// every /c/<token>; it reads the token from the address and loads the data
// through the gateway (/api/c/<token>). No last name or street is ever sent.
import { useEffect, useState } from 'react'
import BookVisit, { type Booking } from '@/components/customer/BookVisit'
import PhotoUpload from '@/components/customer/PhotoUpload'
import SignApprove, { type Approval } from '@/components/customer/SignApprove'
import TrackJob, { type Track } from '@/components/customer/TrackJob'

type View = {
  first_name: string
  job_number: string | null
  title: string
  city: string
  status: string
  total: number | null
  estimate: { number: string; version: number; total: number; issue_date: string; valid_until: string } | null
  has_pdf: boolean
  expires_at: string
  photos?: { can_send: boolean; sent: number; max: number }
  approval?: Approval
  booking?: Booking
  track?: Track
}

const money = (n: number | null | undefined) =>
  n == null ? '' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const day = (s?: string) =>
  // a bare YYYY-MM-DD is a calendar day, not midnight UTC (which shows as the day before here)
  s ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? s + 'T12:00:00' : s).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

export default function CustomerPage() {
  const [token, setToken] = useState('')
  const [view, setView] = useState<View | null>(null)
  const [error, setError] = useState('')

  const load = (t: string) =>
    fetch(`/api/c/${encodeURIComponent(t)}`, { cache: 'no-store' })
      .then(async r => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'We could not load this page.')
        setView(d)
      })
      .catch(e => setError(e.message))

  useEffect(() => {
    const t = window.location.pathname.replace(/\/+$/, '').split('/c/')[1] || ''
    setToken(t)
    if (!t) { setError('This link is not complete. Please use the whole link you were sent.'); return }
    load(t)
  }, [])

  return (
    <div className="w-full bg-gray-50 min-h-[70vh] py-12 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow p-6 md:p-8">
        {!view && !error && <p className="text-gray-500">Loading…</p>}
        {error && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-3">Link not available</h1>
            <p className="text-gray-700">{error}</p>
            <p className="text-gray-700 mt-4">
              Call or text <a className="text-blue-700 font-semibold" href="tel:+14089002672">(408) 900-2672</a>.
            </p>
          </div>
        )}
        {view && (
          <div>
            <p className="text-sm text-gray-500 mb-1">
              {view.job_number ? `Job #${view.job_number}` : 'Your request'}{view.city ? ` · ${view.city}` : ''}
            </p>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Hi {view.first_name || 'there'},</h1>
            <p className="text-lg text-gray-800 mb-6">{view.title}</p>
            <div className="rounded-xl bg-blue-50 p-4 mb-6">
              <p className="text-sm text-blue-900 font-semibold">Status</p>
              <p className="text-blue-900">{view.status}</p>
            </div>
            {view.track && <TrackJob token={token} track={view.track} />}
            {(view.estimate || view.total) && (
              <div className="border rounded-xl p-4 mb-6">
                <p className="text-sm text-gray-500">Estimate{view.estimate?.number ? ` ${view.estimate.number}` : ''}</p>
                <p className="text-2xl font-bold text-gray-900">{money(view.estimate?.total ?? view.total)}</p>
                {view.estimate?.valid_until && <p className="text-sm text-gray-500">Good until {day(view.estimate.valid_until)}</p>}
                {view.has_pdf && (
                  <a className="inline-block mt-4 bg-blue-700 text-white font-semibold rounded-lg px-5 py-3"
                     href={`/api/c/${encodeURIComponent(token)}/pdf`} target="_blank" rel="noreferrer noopener">
                    Open the estimate (PDF)
                  </a>
                )}
                {view.has_pdf && (
                  <iframe title="Estimate" className="hidden md:block w-full h-[640px] mt-4 border rounded-lg"
                    src={`/api/c/${encodeURIComponent(token)}/pdf`} />
                )}
              </div>
            )}
            {view.approval && (view.approval.signed || view.approval.can_sign || view.approval.reason) && view.estimate && (
              <SignApprove token={token} approval={view.approval} total={view.estimate.total ?? view.total}
                hasPdf={view.has_pdf} onDone={() => load(token)} />
            )}
            {view.booking && <BookVisit token={token} booking={view.booking} onDone={() => load(token)} />}
            {view.photos?.can_send && <PhotoUpload token={token} sent={view.photos.sent} max={view.photos.max} />}
            <p className="text-gray-700">
              Questions? Call or text Lenny at <a className="text-blue-700 font-semibold" href="tel:+14089002672">(408) 900-2672</a>.
            </p>
            <p className="text-xs text-gray-400 mt-6">This private link works until {day(view.expires_at)}. Please don&apos;t share it.</p>
          </div>
        )}
      </div>
    </div>
  )
}
