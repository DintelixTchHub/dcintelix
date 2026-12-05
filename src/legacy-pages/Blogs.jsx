'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/lib/router-compat'
import { useDispatch, useSelector } from 'react-redux'
import {
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiEye,
  FiLoader,
  FiSearch,
  FiSend,
  FiUser,
} from 'react-icons/fi'
import { Card } from '../components/Button'
import BlogSocialShare from '../components/BlogSocialShare'
import SEO from '../components/SEO'
import { subscribeNewsletter } from '../store/newsletterSlice'
import { formatRelativeTime } from '../lib/blog-date'
import api from '../services/api'

const categories = ['All', 'Technology', 'Business', 'Website', 'Mobile Application']

const formattedDate = (date) => new Date(date).toLocaleDateString('en', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

const articleStructuredData = (blog) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: blog.title,
  description: blog.excerpt,
  articleBody: blog.content,
  datePublished: blog.publishedAt || blog.createdAt,
  dateModified: blog.updatedAt,
  author: { '@type': 'Person', name: blog.author },
  publisher: { '@type': 'Organization', name: 'DCintelix' },
  mainEntityOfPage: `https://www.dcintelix.rw/blogs?article=${encodeURIComponent(blog.slug)}`,
  ...(blog.image && { image: blog.image }),
})

/**
 * @typedef {Object} BlogRecord
 * @property {string} id
 * @property {string} title
 * @property {string} slug
 * @property {string} excerpt
 * @property {string} content
 * @property {string} author
 * @property {string} category
 * @property {number} readTime
 * @property {number} views
 * @property {string | null} image
 * @property {string | null} publishedAt
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/** @param {{ initialBlog?: BlogRecord | null }} props */
export default function Blogs({ initialBlog = null }) {
  const initialBlogSlug = initialBlog?.slug
  const [activeCategory, setActiveCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBlog, setSelectedBlog] = useState(initialBlog)
  const [blogs, setBlogs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const dispatch = useDispatch()
  const { subscribeStatus, subscribeError } = useSelector((state) => state.newsletter)

  useEffect(() => {
    let active = true
    api.get('/blogs')
      .then(({ data }) => {
        if (!Array.isArray(data?.data)) throw new Error('The blog response was not a list.')
        if (active) {
          setBlogs(data.data)
          const articleSlug = new URLSearchParams(window.location.search).get('article')
          if (articleSlug && !initialBlogSlug) {
            const requestedBlog = data.data.find((blog) => blog.slug === articleSlug)
            if (requestedBlog) setSelectedBlog(requestedBlog)
          }
        }
      })
      .catch((error) => {
        console.error('Failed to load public blogs:', error)
        if (active) {
          setLoadError(error.response?.data?.message || 'Articles could not be loaded. Please try again later.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [initialBlogSlug])

  useEffect(() => {
    const slug = selectedBlog?.slug
    if (!slug) return

    api.post(`/blogs/${encodeURIComponent(slug)}/view`)
      .then(({ data }) => {
        const views = data?.data?.views
        if (!Number.isInteger(views)) throw new Error('The blog view response was invalid.')
        setBlogs((current) => current.map((blog) => (
          blog.slug === slug ? { ...blog, views } : blog
        )))
        setSelectedBlog((current) => (
          current?.slug === slug ? { ...current, views } : current
        ))
      })
      .catch((error) => {
        console.error('Failed to record blog view:', error)
      })
  }, [selectedBlog?.slug])

  useEffect(() => {
    const handleHistoryChange = () => {
      const articleSlug = new URLSearchParams(window.location.search).get('article')
      if (!articleSlug) {
        setSelectedBlog(null)
        return
      }

      const matchingBlog = blogs.find((blog) => blog.slug === articleSlug)
      if (matchingBlog) {
        setSelectedBlog(matchingBlog)
        return
      }

      api.get(`/blogs/${encodeURIComponent(articleSlug)}`)
        .then(({ data }) => setSelectedBlog(data?.data || null))
        .catch((error) => {
          console.error('Failed to load linked blog article:', error)
          setSelectedBlog(null)
        })
    }

    window.addEventListener('popstate', handleHistoryChange)
    return () => window.removeEventListener('popstate', handleHistoryChange)
  }, [blogs])

  const query = searchQuery.trim().toLowerCase()
  const filteredBlogs = blogs.filter((blog) => {
    const matchesCategory = activeCategory === 'All' || blog.category === activeCategory
    const matchesSearch = `${blog.title} ${blog.excerpt}`.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })
  const featuredBlog = filteredBlogs[0]

  const openBlog = (blog) => {
    setSelectedBlog(blog)
    const articleUrl = new URL(window.location.href)
    articleUrl.searchParams.set('article', blog.slug)
    window.history.pushState({ article: blog.slug }, '', articleUrl)
  }

  const closeBlog = () => {
    setSelectedBlog(null)
    const articleUrl = new URL(window.location.href)
    articleUrl.searchParams.delete('article')
    window.history.replaceState(null, '', `${articleUrl.pathname}${articleUrl.search}${articleUrl.hash}`)
  }

  const handleNewsletterSubmit = (event) => {
    event.preventDefault()
    if (newsletterEmail.trim()) dispatch(subscribeNewsletter(newsletterEmail.trim()))
  }

  const seoUrl = selectedBlog
    ? `https://www.dcintelix.rw/blogs?article=${encodeURIComponent(selectedBlog.slug)}`
    : 'https://www.dcintelix.rw/blogs'

  return (
    <>
      <SEO
        title={selectedBlog ? `${selectedBlog.title} | DCintelix` : 'Web Development & Digital Business Insights | DCintelix'}
        description={selectedBlog?.excerpt || 'Practical insights on web development, mobile apps, user experience, and digital growth from the DCintelix team.'}
        keywords="blog, articles, web development tips, digital marketing, business growth, technology insights"
        image={selectedBlog?.image || '/dcintelix-team.png'}
        url={seoUrl}
        type={selectedBlog ? 'article' : 'website'}
      />
      {selectedBlog && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(articleStructuredData(selectedBlog)).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <div className="pt-16">
        <section className="bg-gradient-to-b from-[#F8FAFC] to-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <span className="inline-block text-[#0D6D63] font-medium text-sm uppercase tracking-wider mb-4">Insights & News</span>
            <h1 className="text-4xl md:text-5xl font-bold text-[#0F172A] mb-6">Our Blog</h1>
            <p className="text-lg text-[#475569] max-w-2xl">
              Read practical ideas on building websites and software, improving user experience, and solving everyday business challenges.
            </p>
          </div>
        </section>

        <section className="py-8 bg-white border-b border-[#E2E8F0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
              <div className="flex flex-wrap gap-2" aria-label="Filter by category">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    aria-pressed={activeCategory === category}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                      activeCategory === category
                        ? 'bg-[#0D6D63] text-white'
                        : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <label className="relative">
                <span className="sr-only">Search articles</span>
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  placeholder="Search articles..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="w-full md:w-80 pl-11 pr-4 py-2.5 bg-[#F1F5F9] border-0 rounded-lg text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D6D63]"
                />
              </label>
            </div>
          </div>
        </section>

        {featuredBlog && (
          <section className="py-12 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => openBlog(featuredBlog)}
                className="group relative w-full overflow-hidden rounded-2xl bg-[#0D6D63] text-left"
              >
                {featuredBlog.image && (
                  <img src={featuredBlog.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
                )}
                <div className="relative flex flex-col md:flex-row items-center gap-8 p-8 md:p-12">
                  <div className="flex-1">
                    <span className="inline-block px-3 py-1 bg-white/20 text-white text-sm font-medium rounded-full mb-4">Featured Article</span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">{featuredBlog.title}</h2>
                    <p className="text-white/80 mb-6 max-w-xl">{featuredBlog.excerpt}</p>
                    <div className="flex flex-wrap items-center gap-6 text-white/80 text-sm">
                      <span className="flex items-center gap-2">
                        <FiCalendar className="w-4 h-4" />
                        <time dateTime={featuredBlog.publishedAt || featuredBlog.createdAt} title={formattedDate(featuredBlog.publishedAt || featuredBlog.createdAt)}>
                          {formatRelativeTime(featuredBlog.publishedAt || featuredBlog.createdAt)}
                        </time>
                      </span>
                      <span className="flex items-center gap-2"><FiClock className="w-4 h-4" />{featuredBlog.readTime} min read</span>
                      <span className="flex items-center gap-2" aria-label={`${featuredBlog.views || 0} views`}><FiEye className="w-4 h-4" />{featuredBlog.views || 0} views</span>
                    </div>
                  </div>
                  <FiArrowRight className="hidden md:block w-8 h-8 text-white transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            </div>
          </section>
        )}

        <section className="py-12 bg-[#F8FAFC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {isLoading ? (
              <div role="status" className="py-12 text-center text-[#64748B]">
                <FiLoader className="inline h-5 w-5 animate-spin text-[#0D6D63]" /> <span className="ml-2">Loading articles…</span>
              </div>
            ) : loadError ? (
              <p role="alert" className="py-12 text-center text-red-700">{loadError}</p>
            ) : filteredBlogs.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredBlogs.map((blog) => (
                  <Card key={blog.id} className="h-full flex flex-col overflow-hidden" padding="none">
                    {blog.image ? (
                      <img src={blog.image} alt="" className="h-48 w-full object-cover" />
                    ) : (
                      <div className="h-48 bg-gradient-to-br from-[#0D6D63]/15 to-[#0F172A]/10 flex items-center justify-center">
                        <span className="text-xs text-[#0D6D63] font-medium uppercase tracking-wider">{blog.category}</span>
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-4 text-xs text-[#64748B] mb-3">
                        <span className="flex items-center gap-1">
                          <FiCalendar className="w-3.5 h-3.5" />
                          <time dateTime={blog.publishedAt || blog.createdAt} title={formattedDate(blog.publishedAt || blog.createdAt)}>
                            {formatRelativeTime(blog.publishedAt || blog.createdAt)}
                          </time>
                        </span>
                        <span className="flex items-center gap-1"><FiClock className="w-3.5 h-3.5" />{blog.readTime} min</span>
                        <span className="flex items-center gap-1" aria-label={`${blog.views || 0} views`}><FiEye className="w-3.5 h-3.5" />{blog.views || 0}</span>
                      </div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#0D6D63]">{blog.category}</p>
                      <h3 className="text-lg font-semibold text-[#0F172A] mb-2 line-clamp-2">{blog.title}</h3>
                      <p className="text-sm text-[#64748B] mb-4 flex-1 line-clamp-3">{blog.excerpt}</p>
                      <button
                        type="button"
                        onClick={() => openBlog(blog)}
                        className="inline-flex items-center gap-2 text-[#0D6D63] font-medium text-sm hover:gap-3 transition-all"
                      >
                        Read More <FiArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-[#64748B]">
                  {blogs.length === 0 ? 'New insights from our team are coming soon.' : 'No articles found matching your search.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {selectedBlog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button type="button" className="absolute inset-0 bg-[#0F172A]/60 backdrop-blur-sm" onClick={closeBlog} aria-label="Close article" />
            <article role="dialog" aria-modal="true" aria-labelledby="selected-blog-title" className="relative bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={closeBlog}
                className="absolute top-4 right-4 p-2 bg-white/90 rounded-lg text-[#475569] hover:bg-[#F1F5F9] transition-colors z-10"
                aria-label="Close article"
              >
                ×
              </button>
              {selectedBlog.image ? (
                <img src={selectedBlog.image} alt="" className="h-56 w-full rounded-t-2xl object-cover" />
              ) : (
                <div className="h-40 bg-gradient-to-br from-[#0D6D63]/15 to-[#0F172A]/10 rounded-t-2xl" />
              )}
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-4 text-sm text-[#64748B] mb-4">
                  <span className="flex items-center gap-2">
                    <FiCalendar className="w-4 h-4" />
                    <time dateTime={selectedBlog.publishedAt || selectedBlog.createdAt} title={formattedDate(selectedBlog.publishedAt || selectedBlog.createdAt)}>
                      {formatRelativeTime(selectedBlog.publishedAt || selectedBlog.createdAt)}
                    </time>
                  </span>
                  <span className="flex items-center gap-2"><FiClock className="w-4 h-4" />{selectedBlog.readTime} min read</span>
                  <span className="flex items-center gap-2" aria-label={`${selectedBlog.views || 0} views`}><FiEye className="w-4 h-4" />{selectedBlog.views || 0} views</span>
                  <span className="flex items-center gap-2"><FiUser className="w-4 h-4" />{selectedBlog.author}</span>
                </div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#0D6D63]">{selectedBlog.category}</p>
                <h2 id="selected-blog-title" className="text-2xl font-bold text-[#0F172A] mb-4">{selectedBlog.title}</h2>
                <div className="mb-6">
                  <BlogSocialShare blog={selectedBlog} />
                </div>
                <p className="whitespace-pre-line leading-7 text-[#475569]">{selectedBlog.content}</p>
                <div className="mt-8 pt-6 border-t border-[#E2E8F0]">
                  <Link to="/contact" onClick={closeBlog} className="inline-flex items-center gap-2 px-6 py-3 bg-[#0D6D63] text-white font-medium rounded-lg hover:bg-[#0b5c53] transition-colors">
                    Get in Touch <FiArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        )}

        <section className="py-20 lg:py-28 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-[#0F172A] mb-4">Stay Updated</h2>
            <p className="text-lg text-[#475569] mb-8 max-w-2xl mx-auto">
              Subscribe to our newsletter for the latest insights on web development, digital solutions, and technology trends.
            </p>
            {subscribeStatus === 'succeeded' ? (
              <div className="bg-[#0D6D63]/10 border border-[#0D6D63]/30 rounded-lg p-6 max-w-md mx-auto">
                <FiCheck className="w-12 h-12 text-[#0D6D63] mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-[#0F172A] mb-2">Thanks for subscribing!</h3>
                <p className="text-[#475569]">You&apos;ll receive our latest updates in your inbox.</p>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={newsletterEmail}
                  onChange={(event) => setNewsletterEmail(event.target.value)}
                  required
                  className="flex-1 px-5 py-3 bg-[#F1F5F9] border-0 rounded-lg text-[#0F172A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0D6D63]"
                />
                <button
                  type="submit"
                  disabled={subscribeStatus === 'loading'}
                  className="px-6 py-3 bg-[#0D6D63] text-white font-medium rounded-lg hover:bg-[#0b5c53] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {subscribeStatus === 'loading' ? <><FiLoader className="w-4 h-4 animate-spin" />Subscribing...</> : <><FiSend className="w-4 h-4" />Subscribe</>}
                </button>
              </form>
            )}
            {subscribeError && <p role="alert" className="text-red-700 mt-4">{subscribeError}</p>}
          </div>
        </section>
      </div>
    </>
  )
}
