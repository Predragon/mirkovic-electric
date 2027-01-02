import Link from 'next/link'
import CallBox from '@/components/projects/CallBox'
import { posts } from '@/lib/projects'

export const metadata = {
  title: 'Photo Gallery of Our Electrical Work',
  description: 'Photos from real Mirkovic Electric jobs around San Jose and the Bay Area: EV chargers, service panels, subpanels, lighting.',
  alternates: { canonical: '/gallery/' },
}

export default function GalleryPage() {
  const shots = posts().flatMap(p => p.photos.map(ph => ({ ...ph, post: p })))
  return (
    <div className="w-full bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-navy-800">Photo gallery</h1>
        <p className="text-gray-600 mt-2">Tap a photo to read about the job.</p>
        {shots.length ? (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 mt-8">
            {shots.map(s => (
              <Link key={s.src} href={`/projects/${s.post.slug}/`} className="block mb-4 break-inside-avoid group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumb} alt={s.alt} width={s.width} height={s.height} loading="lazy"
                     className="w-full rounded-xl shadow group-hover:opacity-90" />
                <span className="block text-xs text-gray-500 mt-1">{s.post.category} · {s.post.city}</span>
              </Link>
            ))}
          </div>
        ) : <p className="text-gray-600 mt-8">Photos are on the way.</p>}
        <div className="mt-12"><CallBox /></div>
      </div>
    </div>
  )
}
