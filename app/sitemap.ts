import { FEED } from '@/lib/feed'
import { MetadataRoute } from 'next'
import { cityPages, posts } from '@/lib/projects'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://mirkovicelectric.com'

  const services = [
    'general-electrical',
    'power-planning',
    'service-upgrades',
    'ev-charging',
    'permits-pge',
    'audio-systems',
  ]

  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 1,
    },
    {
      url: `${baseUrl}/services`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'yearly' as const,
      priority: 0.8,
    },
    ...(FEED.forms.ev_quote ? [{
      url: `${baseUrl}/ev-charger-quote`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    }] : []),
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
  ]

  const servicePages = services.map((service) => ({
    url: `${baseUrl}/services/${service}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }))

  const projectPages = [
    ...['projects', 'gallery', 'recent-jobs'].map(p => ({
      url: `${baseUrl}/${p}/`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...posts().map(p => ({
      url: `${baseUrl}/projects/${p.slug}/`, lastModified: new Date(p.date || Date.now()),
      changeFrequency: 'yearly' as const, priority: 0.7 })),
    ...cityPages().map(c => ({
      url: `${baseUrl}/recent-jobs/${c.slug}/`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.7 })),
  ]

  return [...staticPages, ...servicePages, ...projectPages]
}
