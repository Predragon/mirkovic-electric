import Link from 'next/link'
import PostCard from '@/components/projects/PostCard'
import { posts } from '@/lib/projects'

// The three newest project posts from JM; nothing shows until there is one.
export default function RecentProjects() {
  const list = posts().slice(0, 3)
  if (!list.length) return null
  return (
    <section className="w-full bg-gray-50 py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <h2 className="text-3xl font-bold text-navy-800">Recent projects</h2>
          <Link href="/projects/" className="text-accent-600 font-semibold underline">See all projects</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{list.map(p => <PostCard key={p.id} post={p} />)}</div>
      </div>
    </section>
  )
}
