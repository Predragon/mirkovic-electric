import Link from 'next/link'
import CallBox from '@/components/projects/CallBox'
import { cities, cityPages, kindsLine, totalJobs } from '@/lib/projects'

export const metadata = {
  title: 'Recent Electrical Jobs Near You',
  description: 'Where Mirkovic Electric works: jobs by city across Santa Clara, San Mateo and Alameda counties.',
  alternates: { canonical: '/recent-jobs/' },
}

export default function RecentJobsPage() {
  const list = cities()
  const pages = new Set(cityPages().map(c => c.slug))
  return (
    <div className="w-full bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-navy-800">Recent jobs near you</h1>
        <p className="text-gray-600 mt-2">
          {list.length ? `${totalJobs()} jobs in ${list.length} cities so far. ` : ''}
          Find your city to see what we did there.
        </p>
        <ul className="grid sm:grid-cols-2 gap-3 mt-8">
          {list.map(c => (
            <li key={c.slug} className="bg-white rounded-xl shadow p-4">
              {pages.has(c.slug)
                ? <Link href={`/recent-jobs/${c.slug}/`} className="text-lg font-bold text-navy-800 underline decoration-accent-500">{c.city}</Link>
                : <span className="text-lg font-bold text-navy-800">{c.city}</span>}
              <span className="text-gray-500"> · {c.jobs} job{c.jobs === 1 ? '' : 's'}</span>
              <p className="text-sm text-gray-600 mt-1">{kindsLine(c.kinds)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12"><CallBox /></div>
      </div>
    </div>
  )
}
