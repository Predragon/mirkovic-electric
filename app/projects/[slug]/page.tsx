import Link from 'next/link'
import { notFound } from 'next/navigation'
import CallBox from '@/components/projects/CallBox'
import PostCard from '@/components/projects/PostCard'
import { SITE, citySlug, cityBySlug, monthYear, postBySlug, posts, postsIn } from '@/lib/projects'

export const dynamicParams = false
const NONE = '_none'   // a static export needs one page even before the first post

export function generateStaticParams() {
  const list = posts()
  return list.length ? list.map(p => ({ slug: p.slug })) : [{ slug: NONE }]
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug)
  if (!post) return { robots: { index: false } }
  const description = (post.problem + ' ' + post.work_done).slice(0, 155)
  return {
    title: post.title,
    description,
    alternates: { canonical: `/projects/${post.slug}/` },
    openGraph: { title: post.title, description, type: 'article', url: `${SITE}/projects/${post.slug}/`,
                 images: post.photos.slice(0, 1).map(p => ({ url: p.src, width: p.width, height: p.height, alt: p.alt })) },
  }
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug)
  if (!post) notFound()
  const city = cityBySlug(citySlug(post.city))
  const more = postsIn(post.city).filter(p => p.id !== post.id).slice(0, 3)
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    datePublished: post.date,
    image: post.photos.map(p => p.src),
    articleSection: post.category,
    contentLocation: { '@type': 'Place', name: `${post.city}, CA` },
    author: { '@type': 'Organization', name: 'Mirkovic Electric', url: SITE },
    publisher: { '@type': 'Organization', name: 'Mirkovic Electric', url: SITE },
    mainEntityOfPage: `${SITE}/projects/${post.slug}/`,
  }
  return (
    <div className="w-full bg-gray-50 py-12 px-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <article className="max-w-3xl mx-auto">
        <p className="text-sm text-gray-500">
          <Link href="/projects/" className="underline">Projects</Link> ·{' '}
          {city ? <Link href={`/recent-jobs/${city.slug}/`} className="underline">{post.city}</Link> : post.city}
          {' '}· {monthYear(post.date)}
        </p>
        <h1 className="text-3xl md:text-4xl font-bold text-navy-800 mt-2">{post.title}</h1>
        <p className="text-accent-600 font-semibold mt-2">{post.category} · {post.city}, CA</p>
        {post.body && <p className="text-lg text-gray-700 mt-5">{post.body}</p>}
        {post.photos[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.photos[0].src} alt={post.photos[0].alt} width={post.photos[0].width} height={post.photos[0].height}
               className="w-full rounded-2xl shadow mt-6" />
        )}
        {post.problem && (<><h2 className="text-xl font-bold text-navy-800 mt-8">The problem</h2>
          <p className="text-gray-700 mt-2">{post.problem}</p></>)}
        {post.work_done && (<><h2 className="text-xl font-bold text-navy-800 mt-8">What we did</h2>
          <p className="text-gray-700 mt-2 whitespace-pre-line">{post.work_done}</p></>)}
        {post.photos.length > 1 && (
          <div className="grid sm:grid-cols-2 gap-4 mt-8">
            {post.photos.slice(1).map(p => (
              <figure key={p.src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" className="w-full rounded-xl shadow" />
                {p.alt && <figcaption className="text-sm text-gray-500 mt-1">{p.alt}</figcaption>}
              </figure>
            ))}
          </div>
        )}
        <div className="mt-12"><CallBox city={post.city} /></div>
      </article>
      {more.length > 0 && (
        <div className="max-w-6xl mx-auto mt-12">
          <h2 className="text-2xl font-bold text-navy-800 mb-4">More jobs in {post.city}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{more.map(p => <PostCard key={p.id} post={p} />)}</div>
        </div>
      )}
    </div>
  )
}
