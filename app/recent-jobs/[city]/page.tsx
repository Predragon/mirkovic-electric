import Link from 'next/link'
import { notFound } from 'next/navigation'
import CallBox from '@/components/projects/CallBox'
import PostCard from '@/components/projects/PostCard'
import { cityBySlug, cityPages, kindsLine, postsIn } from '@/lib/projects'

export const dynamicParams = false
const NONE = '_none'

export function generateStaticParams() {
  const list = cityPages()
  return list.length ? list.map(c => ({ city: c.slug })) : [{ city: NONE }]
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const c = cityBySlug((await params).city)
  if (!c) return { robots: { index: false } }
  return {
    title: `Electrician in ${c.city}, CA: Recent Jobs`,
    description: `Mirkovic Electric in ${c.city}: ${c.jobs ? `${c.jobs} jobs so far, ` : ''}EV chargers, panel upgrades and more. Licensed C-10 #627414, permits handled.`,
    alternates: { canonical: `/recent-jobs/${c.slug}/` },
  }
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const c = cityBySlug((await params).city)
  if (!c) notFound()
  const list = postsIn(c.city)
  return (
    <div className="w-full bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <p className="text-sm text-gray-500"><Link href="/recent-jobs/" className="underline">Recent jobs near you</Link></p>
        <h1 className="text-3xl md:text-4xl font-bold text-navy-800 mt-2">Electrical work in {c.city}</h1>
        {c.jobs > 0 && (
          <p className="text-gray-700 mt-3 text-lg">
            {c.jobs} job{c.jobs === 1 ? '' : 's'} in {c.city} so far: {kindsLine(c.kinds)}.
          </p>
        )}
        {list.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">{list.map(p => <PostCard key={p.id} post={p} />)}</div>
        ) : (
          <p className="text-gray-600 mt-6">Project write-ups for {c.city} are coming soon.</p>
        )}
        <div className="mt-12"><CallBox city={c.city} /></div>
      </div>
    </div>
  )
}
