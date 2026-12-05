'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/lib/router-compat'
import { FiEye } from 'react-icons/fi'
import { formatRelativeTime } from '../lib/blog-date'
import api from '../services/api'

export default function BlogPreview() {
  const [posts, setPosts] = useState([])

  useEffect(() => {
    let active = true
    api.get('/blogs')
      .then(({ data }) => {
        if (active && Array.isArray(data?.data)) setPosts(data.data.slice(0, 3))
      })
      .catch((error) => {
        console.error('Failed to load homepage blog posts:', error)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="py-12 md:py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="inline-block text-[#0D6D63] font-medium text-xs uppercase tracking-wider mb-2">Insights</span>
          <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-[#0F172A]">From Our Blog</h2>
          <p className="text-sm text-[#475569] max-w-2xl mx-auto mt-3">Ideas and practical advice on websites, software, mobile apps, and growing a business online.</p>
        </div>

        {posts.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article key={post.id} className="card-modern overflow-hidden transition-transform hover:-translate-y-1">
                {post.image ? (
                  <img src={post.image} alt="" className="h-40 w-full object-cover" />
                ) : (
                  <div className="h-40 bg-gradient-to-br from-[#0D6D63]/10 to-[#0F172A]/10" />
                )}
                <div className="p-5">
                  <div className="text-xs text-[#0D6D63] font-medium uppercase tracking-wider mb-2">{post.category}</div>
                  <h3 className="text-sm md:text-base font-semibold mb-2 line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-[#64748B] mb-4 line-clamp-3">{post.excerpt}</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]" title={new Date(post.publishedAt || post.createdAt).toLocaleString()}>
                      {formatRelativeTime(post.publishedAt || post.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#64748B]" aria-label={`${post.views || 0} views`}>
                      <FiEye className="h-3.5 w-3.5" />{post.views || 0}
                    </span>
                    <Link to="/blogs" className="text-[#0D6D63] font-medium">Read</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-[#64748B]">New insights from our team are coming soon.</p>
        )}
      </div>
    </section>
  )
}
