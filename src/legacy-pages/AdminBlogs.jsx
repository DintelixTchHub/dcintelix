'use client'

import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiBookOpen, FiEdit, FiImage, FiMenu, FiPlus, FiTrash2, FiX } from 'react-icons/fi'
import { useNavigate } from '@/lib/router-compat'
import AdminSidebar from '../components/AdminSidebar'
import BlogSocialShare from '../components/BlogSocialShare'
import api from '../services/api'
import { checkAuth, logout } from '../store/authSlice'

const categories = ['Technology', 'Business', 'Website', 'Mobile Application']
const emptyForm = {
  title: '',
  excerpt: '',
  content: '',
  author: '',
  category: 'Technology',
  status: 'DRAFT',
  scheduledDate: '',
  scheduledTime: '',
}

const formatDate = (date) => new Date(date).toLocaleDateString('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const statusLabel = {
  DRAFT: 'Draft',
  SCHEDULED: 'Scheduled',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
}

const scheduledFieldsFor = (date) => {
  if (!date) return { scheduledDate: '', scheduledTime: '' }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kigali',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(date))
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return {
    scheduledDate: `${values.year}-${values.month}-${values.day}`,
    scheduledTime: `${values.hour}:${values.minute}`,
  }
}

const formatKigaliDateTime = (date) =>
  `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Kigali',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))} CAT (UTC+2)`

export default function AdminBlogs() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isAuthenticated, status: authStatus } = useSelector((state) => state.auth)
  const [authCheckComplete, setAuthCheckComplete] = useState(false)
  const [blogs, setBlogs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('ALL')

  useEffect(() => {
    dispatch(checkAuth()).finally(() => setAuthCheckComplete(true))
  }, [dispatch])

  useEffect(() => {
    if (!imagePreview.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  useEffect(() => {
    if (authCheckComplete && !isAuthenticated) navigate('/admin/login')
  }, [authCheckComplete, isAuthenticated, navigate])

  useEffect(() => {
    if (!isAuthenticated) return undefined
    let active = true
    setIsLoading(true)
    setLoadError('')
    api.get('/admin/blogs')
      .then(({ data }) => {
        if (!Array.isArray(data?.data)) throw new Error('The blogs response was not a list.')
        if (active) setBlogs(data.data)
      })
      .catch((error) => {
        console.error('Failed to load admin blogs:', error)
        if (active) setLoadError(error.response?.data?.message || 'Blogs could not be loaded. Please try again.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAuthenticated])

  const reloadBlogs = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get('/admin/blogs')
      if (!Array.isArray(data?.data)) throw new Error('The blogs response was not a list.')
      setBlogs(data.data)
      return true
    } catch (error) {
      console.error('Failed to refresh admin blogs:', error)
      setLoadError(error.response?.data?.message || 'Blogs could not be loaded. Please try again.')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const openNewBlogForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setSelectedImage(null)
    setImagePreview('')
    setSaveError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const openEditBlogForm = (blog) => {
    setEditingId(blog.id)
    setForm({
      title: blog.title,
      excerpt: blog.excerpt,
      content: blog.content,
      author: blog.author,
      category: blog.category,
      status: blog.status,
      ...scheduledFieldsFor(blog.scheduledAt),
    })
    setSelectedImage(null)
    setImagePreview(blog.image || '')
    setSaveError('')
    setNotice('')
    setIsFormOpen(true)
  }

  const closeBlogForm = () => {
    setIsFormOpen(false)
    setSelectedImage(null)
    setImagePreview('')
  }

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const selectImage = (event) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const saveBlog = async (event) => {
    event.preventDefault()
    let scheduledAt = null
    if (form.status === 'SCHEDULED') {
      if (!form.scheduledDate || !form.scheduledTime) {
        setSaveError('Choose both a scheduled publication date and time.')
        return
      }
      const scheduledDate = new Date(`${form.scheduledDate}T${form.scheduledTime}:00+02:00`)
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        setSaveError('Choose a future date and time in Africa/Kigali.')
        return
      }
      scheduledAt = scheduledDate.toISOString()
    }

    setIsSaving(true)
    setSaveError('')
    setNotice('')

    const formData = new FormData()
    const blogData = { ...form, scheduledAt }
    delete blogData.scheduledDate
    delete blogData.scheduledTime
    formData.append('blogData', JSON.stringify(blogData))
    if (selectedImage) formData.append('imageFile', selectedImage)

    try {
      const request = editingId
        ? api.patch(`/admin/blogs/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        : api.post('/admin/blogs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      const response = await request
      closeBlogForm()
      const refreshed = await reloadBlogs()
      setNotice(refreshed
        ? (response.data?.warning || (editingId ? 'Blog updated.' : form.status === 'PUBLISHED' ? 'Blog published.' : 'Draft saved.'))
        : 'Your changes were saved, but the blog list could not be refreshed.')
    } catch (error) {
      console.error('Failed to save blog:', error)
      setSaveError(error.response?.data?.message || 'The blog could not be saved. Please review the fields and try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const removeBlog = async (blog) => {
    if (!window.confirm(`Permanently delete "${blog.title}"? This cannot be undone.`)) return
    setNotice('')
    try {
      const { data } = await api.delete(`/admin/blogs/${blog.id}`)
      setNotice(data?.warning || 'Blog deleted.')
      await reloadBlogs()
    } catch (error) {
      console.error('Failed to delete blog:', error)
      setLoadError(error.response?.data?.message || 'The blog could not be deleted. Please try again.')
    }
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/admin/login')
  }

  const handleTabChange = (tab) => {
    if (tab === 'projects') navigate('/admin/projects')
    else if (tab !== 'blogs') navigate('/admin/dashboard')
  }

  const readTime = Math.max(1, Math.ceil(form.content.trim().split(/\s+/).filter(Boolean).length / 200))
  const visibleBlogs = statusFilter === 'ALL'
    ? blogs
    : blogs.filter((blog) => blog.status === statusFilter)
  const statusFilters = [
    { value: 'ALL', label: 'All', count: blogs.length },
    { value: 'DRAFT', label: 'Draft', count: blogs.filter((blog) => blog.status === 'DRAFT').length },
    { value: 'SCHEDULED', label: 'Scheduled', count: blogs.filter((blog) => blog.status === 'SCHEDULED').length },
    { value: 'PUBLISHED', label: 'Published', count: blogs.filter((blog) => blog.status === 'PUBLISHED').length },
  ]

  if (!authCheckComplete || authStatus === 'loading') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-[#0D6D63]" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {sidebarOpen && (
        <button type="button" className="fixed inset-0 z-40 bg-[#0F172A]/40 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close admin menu" />
      )}
      <div className={sidebarOpen ? 'fixed inset-y-0 left-0 z-50 lg:static' : 'fixed inset-y-0 left-0 z-50 -translate-x-full lg:static lg:translate-x-0'}>
        <AdminSidebar user={user} activeTab="blogs" isOpen={sidebarOpen} onTabChange={handleTabChange} onLogout={handleLogout} />
      </div>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-4 py-3 shadow-sm backdrop-blur-sm md:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen((open) => !open)} className="rounded-lg p-2 text-[#475569] hover:bg-[#F1F5F9] lg:hidden" aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}>
              {sidebarOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
            </button>
            <h1 className="text-lg font-semibold">Blogs</h1>
          </div>
          <a href="/" className="text-xs font-medium text-[#0D6D63] hover:text-[#0b5c53]">View Site →</a>
        </header>

        <div className="mx-auto max-w-6xl p-4 md:p-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-sm font-medium text-[#0D6D63]">Insights</p>
              <h2 className="text-2xl font-bold text-[#0F172A]">Manage your blog</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B]">Write once, save a draft, or publish directly to the public blog.</p>
            </div>
            <button type="button" onClick={openNewBlogForm} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6D63] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0b5c53]">
              <FiPlus className="h-4 w-4" /> Write a blog
            </button>
          </div>

          {notice && <p role="status" className="mb-5 rounded-xl border border-[#0D6D63]/20 bg-white px-4 py-3 text-sm text-[#0D6D63]">{notice}</p>}
          {loadError && (
            <div role="alert" className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700">
              <span>{loadError}</span>
              <button type="button" onClick={reloadBlogs} className="shrink-0 font-semibold underline">Try again</button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter blogs by status">
            {statusFilters.map(({ value, label, count }) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                aria-pressed={statusFilter === value}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  statusFilter === value
                    ? 'bg-[#0D6D63] text-white'
                    : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0D6D63] hover:text-[#0D6D63]'
                }`}
              >
                {label} <span className={statusFilter === value ? 'text-white/75' : 'text-[#94A3B8]'}>({count})</span>
              </button>
            ))}
          </div>

          <section aria-label="Managed blogs" className="space-y-3">
            {isLoading ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">Loading blogs…</div>
            ) : blogs.length === 0 && !loadError ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0D6D63]/10 text-[#0D6D63]"><FiBookOpen className="h-6 w-6" /></span>
                <h3 className="text-lg font-semibold">Start your blog</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">Create a draft or publish your first article. Published posts appear on the public blog and homepage.</p>
                <button type="button" onClick={openNewBlogForm} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0D6D63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5c53]">
                  <FiPlus className="h-4 w-4" /> Write a blog
                </button>
              </div>
            ) : visibleBlogs.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-10 text-center text-sm text-[#64748B]">
                No {statusFilter.toLowerCase()} blogs yet.
              </div>
            ) : visibleBlogs.map((blog) => (
              <article key={blog.id} className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                {blog.image ? (
                  <img src={blog.image} alt="" className="h-20 w-24 shrink-0 rounded-lg bg-[#F1F5F9] object-cover" />
                ) : (
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-lg bg-[#0D6D63]/10 text-[#0D6D63]"><FiImage className="h-6 w-6" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#0D6D63]">{blog.category}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      blog.status === 'PUBLISHED'
                        ? 'bg-[#0D6D63]/10 text-[#0D6D63]'
                        : blog.status === 'SCHEDULED'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}>{statusLabel[blog.status] || blog.status}</span>
                  </div>
                  <h3 className="truncate text-base font-semibold">{blog.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{blog.excerpt}</p>
                  {blog.status === 'SCHEDULED' && blog.scheduledAt && (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      Publishes {formatKigaliDateTime(blog.scheduledAt)}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-[#94A3B8]">
                    {blog.author} · {blog.readTime} min read · {blog.views || 0} views · Updated {formatDate(blog.updatedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => openEditBlogForm(blog)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#0D6D63] hover:text-[#0D6D63]">
                    <FiEdit className="h-4 w-4" /> Edit
                  </button>
                  {blog.status === 'PUBLISHED' && (
                    <BlogSocialShare blog={blog} admin />
                  )}
                  <button type="button" onClick={() => removeBlog(blog)} className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] transition-colors hover:border-red-200 hover:text-red-700" aria-label={`Delete ${blog.title}`}>
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>

      {isFormOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0F172A]/60 p-3 sm:p-6">
          <div role="dialog" aria-modal="true" aria-labelledby="blog-form-title" className="mx-auto my-2 max-w-3xl rounded-2xl bg-white shadow-[0_25px_70px_rgba(15,23,42,0.25)] sm:my-8">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0D6D63]">Blog article</p>
                <h2 id="blog-form-title" className="mt-1 text-xl font-bold text-[#0F172A]">{editingId ? 'Edit blog' : 'Write a blog'}</h2>
                <p className="mt-1 text-sm text-[#64748B]">These are the same details readers see on the public blog.</p>
              </div>
              <button type="button" onClick={closeBlogForm} className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]" aria-label="Close blog form"><FiX className="h-5 w-5" /></button>
            </div>

            <form onSubmit={saveBlog} className="space-y-6 p-5 sm:p-6">
              {saveError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>}

              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A]">Article details</h3>
                <label className="block text-sm font-medium text-[#334155]">
                  Title <span className="text-[#0D6D63]">*</span>
                  <input name="title" value={form.title} onChange={updateForm} required maxLength={140} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15" placeholder="Give your article a clear title" />
                </label>
                <label className="block text-sm font-medium text-[#334155]">
                  Short summary <span className="text-[#0D6D63]">*</span>
                  <textarea name="excerpt" value={form.excerpt} onChange={updateForm} required rows={2} maxLength={400} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15" placeholder="A short introduction shown on article cards." />
                  <span className="mt-1 block text-right text-xs text-[#94A3B8]">{form.excerpt.length}/400</span>
                </label>
                <label className="block text-sm font-medium text-[#334155]">
                  Article content <span className="text-[#0D6D63]">*</span>
                  <textarea name="content" value={form.content} onChange={updateForm} required rows={12} maxLength={30000} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm leading-6 outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15" placeholder="Write your article here. Use a blank line between paragraphs." />
                  <span className="mt-1 block text-xs text-[#64748B]">Plain text is supported. Use blank lines to separate paragraphs. Estimated reading time: {readTime} min.</span>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#334155]">
                    Author <span className="text-[#0D6D63]">*</span>
                    <input name="author" value={form.author} onChange={updateForm} required maxLength={100} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15" placeholder="Author name" />
                  </label>
                  <label className="block text-sm font-medium text-[#334155]">
                    Category <span className="text-[#0D6D63]">*</span>
                    <select name="category" value={form.category} onChange={updateForm} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15">
                      {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                    </select>
                  </label>
                </div>
                <div>
                  <label htmlFor="blog-cover" className="block text-sm font-medium text-[#334155]">Cover image (optional)</label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9] text-[#94A3B8]">
                      {imagePreview ? <img src={imagePreview} alt="Blog cover preview" className="h-full w-full object-cover" /> : <FiImage className="h-6 w-6" />}
                    </div>
                    <input id="blog-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectImage} className="min-w-0 text-sm text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0D6D63]/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0D6D63] hover:file:bg-[#0D6D63]/15" />
                  </div>
                  <p className="mt-1.5 text-xs text-[#64748B]">JPG, PNG, or WebP up to 10 MB. Uploading a new image replaces the current cover.</p>
                </div>
                <label className="block text-sm font-medium text-[#334155]">
                  Publishing status
                  <select name="status" value={form.status} onChange={updateForm} className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15">
                    <option value="DRAFT">Save as draft</option>
                    <option value="PUBLISHED">Publish now</option>
                    <option value="SCHEDULED">Schedule publication</option>
                    {editingId && <option value="ARCHIVED">Archive</option>}
                  </select>
                  <span className="mt-1 block text-xs text-[#64748B]">Drafts and scheduled articles remain private until published.</span>
                </label>
                {form.status === 'SCHEDULED' && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <p className="mb-3 text-sm font-semibold text-[#0F172A]">Schedule publication</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#334155]">
                        Publication date
                        <input
                          type="date"
                          name="scheduledDate"
                          value={form.scheduledDate}
                          onChange={updateForm}
                          required
                          className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#334155]">
                        Publication time
                        <input
                          type="time"
                          name="scheduledTime"
                          value={form.scheduledTime}
                          onChange={updateForm}
                          required
                          className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                        />
                      </label>
                    </div>
                    <p className="mt-2 text-xs text-[#64748B]">Times use Africa/Kigali (CAT, UTC+2).</p>
                  </div>
                )}
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeBlogForm} className="rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]">Cancel</button>
                <button type="submit" disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6D63] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5c53] disabled:cursor-not-allowed disabled:opacity-60">
                  {isSaving ? 'Saving…' : form.status === 'PUBLISHED' ? 'Publish blog' : 'Save blog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
