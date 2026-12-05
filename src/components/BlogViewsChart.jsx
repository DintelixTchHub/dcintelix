'use client'

import { useEffect, useState } from 'react'
import { FiEye } from 'react-icons/fi'
import api from '../services/api'

const categories = ['Technology', 'Business', 'Website', 'Mobile Application']

export default function BlogViewsChart() {
  const [blogs, setBlogs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadBlogs = async () => {
    setIsLoading(true)
    setError('')
    try {
      const { data } = await api.get('/admin/blogs')
      if (!Array.isArray(data?.data)) throw new Error('The blogs response was not a list.')
      setBlogs(data.data)
    } catch (requestError) {
      console.error('Failed to load blog view analytics:', requestError)
      setError(requestError.response?.data?.message || 'Blog view analytics could not be loaded.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadBlogs()
  }, [])

  const topicViews = categories.map((category) => ({
    category,
    views: blogs
      .filter((blog) => blog.status === 'PUBLISHED' && blog.category === category)
      .reduce((total, blog) => total + (Number(blog.views) || 0), 0),
  }))
  const maximumViews = Math.max(1, ...topicViews.map(({ views }) => views))
  const totalViews = topicViews.reduce((total, topic) => total + topic.views, 0)

  return (
    <section aria-labelledby="blog-views-heading" className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm md:p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#0D6D63]">
            <FiEye className="h-4 w-4" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Public readership</p>
          </div>
          <h3 id="blog-views-heading" className="mt-1 text-lg font-semibold text-[#0F172A]">Blog views by topic</h3>
          <p className="mt-1 text-sm text-[#64748B]">Total views</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#64748B]">Total views</p>
          <p className="mt-1 text-xl font-bold text-[#0F172A]">{totalViews}</p>
        </div>
      </div>

      {isLoading ? (
        <p role="status" className="py-5 text-center text-sm text-[#64748B]">Loading blog views…</p>
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={loadBlogs} className="font-semibold underline">Try again</button>
        </div>
      ) : (
        <div role="img" aria-label={`Blog views by topic: ${topicViews.map(({ category, views }) => `${category}, ${views} views`).join('; ')}`} className="space-y-4">
          {topicViews.map(({ category, views }) => (
            <div key={category} className="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-3">
              <span className="truncate text-sm font-medium text-[#475569]" title={category}>{category}</span>
              <div className="h-3 overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className="h-full rounded-full bg-[#0D6D63] transition-[width]"
                  style={{ width: `${(views / maximumViews) * 100}%` }}
                />
              </div>
              <span className="min-w-8 text-right text-sm font-semibold tabular-nums text-[#0F172A]">{views}</span>
            </div>
          ))}
          {totalViews === 0 && <p className="text-center text-xs text-[#94A3B8]">Views will appear here as readers open published articles.</p>}
        </div>
      )}
    </section>
  )
}
