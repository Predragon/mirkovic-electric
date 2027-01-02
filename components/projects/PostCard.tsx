import Link from 'next/link'
import type { Post } from '@/lib/feed'
import { monthYear } from '@/lib/projects'

export default function PostCard({ post }: { post: Post }) {
  const cover = post.photos[0]
  return (
    <Link href={`/projects/${post.slug}/`} className="group block bg-white rounded-2xl shadow hover:shadow-lg transition overflow-hidden">
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.thumb} alt={cover.alt} width={cover.width} height={cover.height} loading="lazy"
             className="w-full aspect-[4/3] object-cover group-hover:scale-[1.02] transition" />
      )}
      <div className="p-5">
        <p className="text-sm text-accent-600 font-semibold">{post.category} · {post.city}</p>
        <h3 className="text-lg font-bold text-navy-800 mt-1">{post.title}</h3>
        <p className="text-gray-600 text-sm mt-2 line-clamp-3">{post.problem || post.body}</p>
        <p className="text-xs text-gray-400 mt-3">{monthYear(post.date)}</p>
      </div>
    </Link>
  )
}
