import type { Metadata } from 'next'
import Blogs from '@/legacy-pages/Blogs'
import { createSeoMetadata, socialShareImage } from '@/lib/seo-metadata'

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5003/api/v1/'
).replace(/\/+$/, '')

const pageMetadata = createSeoMetadata({
  title: 'Web Development & Digital Business Insights | DCintelix',
  description:
    'Practical insights on web development, mobile apps, user experience, and digital growth from the DCintelix team.',
  keywords:
    'blog, articles, web development tips, digital marketing, business growth, technology insights',
  url: '/blogs',
})

type BlogRecord = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  author: string
  category: string
  readTime: number
  views: number
  image: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

type BlogsPageProps = {
  searchParams: Promise<{ article?: string | string[] }>
}

async function getPublishedBlog(slug: string): Promise<BlogRecord | null> {
  const response = await fetch(`${apiBaseUrl}/blogs/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Could not load blog metadata (${response.status})`)
  const result = await response.json()
  return result?.data || null
}

export async function generateMetadata({
  searchParams,
}: BlogsPageProps): Promise<Metadata> {
  const { article } = await searchParams
  if (typeof article !== 'string' || !article) return pageMetadata

  const blog = await getPublishedBlog(article)
  if (!blog) return pageMetadata

  return createSeoMetadata({
    title: blog.title,
    description: blog.excerpt,
    url: `/blogs?article=${encodeURIComponent(blog.slug)}`,
    image: blog.image || socialShareImage,
    type: 'article',
  })
}

export default async function BlogsPage({ searchParams }: BlogsPageProps) {
  const { article } = await searchParams
  const initialBlog =
    typeof article === 'string' && article ? await getPublishedBlog(article) : null
  return <Blogs initialBlog={initialBlog} />
}
