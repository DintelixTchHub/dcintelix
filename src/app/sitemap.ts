import type { MetadataRoute } from 'next'

export const revalidate = 60

const publicRoutes = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/projects', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/blogs', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/contact', priority: 0.64, changeFrequency: 'monthly' },
  { path: '/privacy', priority: 0.64, changeFrequency: 'monthly' },
  { path: '/testimonials', priority: 0.64, changeFrequency: 'monthly' },
  { path: '/careers', priority: 0.64, changeFrequency: 'monthly' },
] as const

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date()

  const routes: MetadataRoute.Sitemap = publicRoutes.map(({ path, priority, changeFrequency }) => ({
    url: new URL(path, 'https://www.dcintelix.rw').toString(),
    lastModified,
    changeFrequency,
    priority,
  }))

  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5003/api/v1/'
  ).replace(/\/+$/, '')
  try {
    const response = await fetch(`${apiBaseUrl}/blogs`, {
      next: { revalidate: 60 },
    })
    if (!response.ok)
      throw new Error(`Could not load published blogs for sitemap (${response.status})`)

    const result = await response.json()
    if (!Array.isArray(result?.data))
      throw new Error('The published blogs response for the sitemap was not a list.')

    return [
      ...routes,
      ...result.data.map((blog: { slug: string; publishedAt?: string | null; updatedAt?: string }) => ({
        url: `https://www.dcintelix.rw/blogs?article=${encodeURIComponent(blog.slug)}`,
        lastModified: blog.publishedAt
          ? new Date(blog.publishedAt)
          : blog.updatedAt
            ? new Date(blog.updatedAt)
            : lastModified,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ]
  } catch (error) {
    console.error('Failed to add published blogs to the sitemap:', error)
    return routes
  }
}
