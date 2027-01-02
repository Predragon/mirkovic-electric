import { FEED } from '@/lib/feed'

function StarIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function GoogleIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}

function ColoredGoogleIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  )
}

// The real Google rating and review count come from JM (google_rating.py,
// checked daily) through the publish feed. No review texts or names are copied.
const REVIEW_URL = 'https://g.page/r/CSx7SMmOvAtIEBM/review'

function Stars({ value, size = 'w-6 h-6' }: { value: number; size?: string }): JSX.Element {
  return (
    <div className="flex gap-1" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i))
        return (
          <span key={i} className={`relative inline-block ${size}`}>
            <StarIcon className={`absolute inset-0 ${size} text-gray-300 fill-current`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <StarIcon className={`${size} text-yellow-400 fill-current`} />
            </span>
          </span>
        )
      })}
    </div>
  )
}

export default function CustomerReviews(): JSX.Element {
  const rating = FEED.rating
  const listing = rating?.url || REVIEW_URL
  return (
    <section className="py-16 bg-white">
      <div className="container-max">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-accent-500 font-semibold mb-2 tracking-wide uppercase text-sm">Customer Reviews</p>
          <h2 className="text-3xl md:text-4xl font-bold text-navy-800 mb-6">What Our Customers Say</h2>
          {rating && (
            <div className="inline-flex flex-col items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-8 py-6 mb-8">
              <div className="flex items-center gap-3">
                <ColoredGoogleIcon className="w-8 h-8" />
                <span className="text-4xl font-bold text-navy-800">{rating.value.toFixed(1)}</span>
                <Stars value={rating.value} />
              </div>
              <p className="text-gray-600" aria-label={`Rated ${rating.value.toFixed(1)} out of 5 from ${rating.count} Google reviews`}>
                {rating.value.toFixed(1)} out of 5 from {rating.count} Google {rating.count === 1 ? 'review' : 'reviews'}
              </p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={listing}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white border-2 border-gray-300 hover:border-accent-500 rounded-lg font-semibold text-gray-700 hover:text-accent-600 transition-all hover:shadow-lg"
            >
              <ColoredGoogleIcon className="w-6 h-6" />
              {rating ? `Read all ${rating.count} reviews on Google` : 'Read our reviews on Google'}
            </a>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 text-gray-600 hover:text-accent-600 font-semibold"
            >
              <GoogleIcon className="w-5 h-5" />
              Leave a review
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
