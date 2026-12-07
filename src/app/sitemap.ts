
import type { MetadataRoute } from 'next'

export const revalidate = 300

const SITE_URL = 'https://www.dcintelix.rw'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '')

const publicRoutes = [
  {
    url: `${SITE_URL}/`,
    changeFrequency: 'weekly',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/projects`,
    changeFrequency: 'weekly',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/blogs`,
    changeFrequency: 'daily',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/about`,
    changeFrequency: 'monthly',
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/contact`,
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/testimonials`,
    changeFrequency: 'monthly',
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/careers`,
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/privacy`,
    changeFrequency: 'yearly',
    priority: 0.3,
  },
] as const satisfies MetadataRoute.Sitemap

type Blog = {
  slug: string
  publishedAt?: string | null
  updatedAt?: string | null
  createdAt?: string | null
}

type Project = {
  id: string | number
  title: string
  publishedAt?: string | null
  updatedAt?: string | null
  createdAt?: string | null
}

/**
 * Generate a clean, SEO-friendly slug from a project title.
 */
function generateSlug(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Return the first valid date.
 */
function getValidDate(
  ...dates: (string | null | undefined)[]
): Date | undefined {
  for (const date of dates) {
    if (!date) continue

    const parsed = new Date(date)

    if (!Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }

  return undefined
}

/**
 * Fetch dynamic content from the API.
 */
async function fetchContent<T>(
  endpoint: 'blogs' | 'projects'
): Promise<T[]> {
  if (!API_BASE_URL) {
    console.error('NEXT_PUBLIC_API_URL is not configured.')
    return []
  }

  try {
    const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
      next: { revalidate: 300 },
    })

    if (!response.ok) {
      throw new Error(
        `${endpoint} API returned status ${response.status}`
      )
    }

    const result = await response.json()

    if (!Array.isArray(result?.data)) {
      throw new Error(
        `Invalid ${endpoint} API response: expected result.data to be an array.`
      )
    }

    return result.data as T[]
  } catch (error) {
    console.error(`Failed to fetch ${endpoint} for sitemap:`, error)
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [blogs, projects] = await Promise.all([
    fetchContent<Blog>('blogs'),
    fetchContent<Project>('projects'),
  ])

  /**
   * Dynamic blog pages.
   * Existing URL structure: /blogs?article=slug
   */
    const blogEntries = blogs
    .filter(
      (blog) =>
        typeof blog.slug === 'string' &&
        blog.slug.trim().length > 0
    )
    .map((blog) => {
      const url = new URL('/blogs', SITE_URL)
      url.searchParams.set('article', blog.slug)

      return {
        url: url.toString(),
        lastModified: getValidDate(
          blog.updatedAt,
          blog.publishedAt,
          blog.createdAt
        ),
          changeFrequency: 'monthly' as const,
        priority: 0.9,
      }
    })

  /**
   * Dynamic project pages.
   * URL structure: /projects/title-based-slug-id
   */
    const projectEntries = projects
    .filter(
      (project) =>
        project.id !== undefined &&
        project.id !== null &&
        String(project.id).trim().length > 0 &&
        typeof project.title === 'string' &&
        project.title.trim().length > 0
    )
    .map((project) => {
      const slug = generateSlug(project.title)
      const uniqueId = encodeURIComponent(String(project.id))

      return {
        url: `${SITE_URL}/projects/${slug}-${uniqueId}`,
        lastModified: getValidDate(
          project.updatedAt,
          project.publishedAt,
          project.createdAt
        ),
          changeFrequency: 'monthly' as const,
        priority: 1.0,
      }
    })
    .filter((project) => project.url.length > 0)

  /**
   * Combine all URLs and remove duplicates.
   */
  const allEntries = [
    ...publicRoutes,
    ...blogEntries,
    ...projectEntries,
  ]

  return Array.from(
    new Map(
      allEntries.map((entry) => [entry.url, entry])
    ).values()
  )
}
