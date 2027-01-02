import Link from 'next/link'
import PostCard from '@/components/projects/PostCard'
import CallBox from '@/components/projects/CallBox'
import { posts } from '@/lib/projects'

export const metadata = {
  title: 'Recent Electrical Projects in the Bay Area',
  description: 'Real jobs by Mirkovic Electric: EV chargers, panel upgrades, subpanels and more across San Jose and the Bay Area, with photos and what we did.',
  alternates: { canonical: '/projects/' },
}

export default function ProjectsPage() {
  const list = posts()
  return (
    <div className="w-full bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-navy-800">Recent projects</h1>
        <p className="text-gray-600 mt-2 max-w-2xl">
          Real jobs from around the Bay Area: what the homeowner needed and what we did. See also the{' '}
          <Link href="/gallery/" className="text-accent-600 underline">photo gallery</Link> and{' '}
          <Link href="/recent-jobs/" className="text-accent-600 underline">recent jobs near you</Link>.
        </p>
        {list.length ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {list.map(p => <PostCard key={p.id} post={p} />)}
          </div>
        ) : (
          <p className="text-gray-600 mt-8">New project posts are on the way.</p>
        )}
        <div className="mt-12"><CallBox /></div>
      </div>
    </div>
  )
}
