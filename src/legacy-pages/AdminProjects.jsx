'use client'

import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { FiEdit, FiImage, FiLayers, FiMenu, FiPlus, FiX } from 'react-icons/fi'
import { useNavigate } from '@/lib/router-compat'
import AdminSidebar from '../components/AdminSidebar'
import api from '../services/api'
import { checkAuth, logout } from '../store/authSlice'

const categories = [
  'Website Design',
  'Web Applications',
  'E-commerce Development',
  'Mobile Apps',
  'Logo Design',
  'Flyer Design',
]

const emptyForm = {
  title: '',
  category: 'Web Applications',
  shortDescription: '',
  detailedDescription: '',
  tags: '',
  image: '',
  siteURL: '',
  comingSoon: false,
  challenge: '',
  solution: '',
  results: '',
  isFeatured: false,
  status: 'DRAFT',
}

const formFromProject = (project) => ({
  ...emptyForm,
  ...project,
  tags: project.tags.join(', '),
  siteURL: project.siteURL || '',
  challenge: project.challenge || '',
  solution: project.solution || '',
  results: project.results || '',
})

const formatDate = (date) => new Date(date).toLocaleDateString('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

export default function AdminProjects() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isAuthenticated, status: authStatus } = useSelector((state) => state.auth)
  const [authCheckComplete, setAuthCheckComplete] = useState(false)
  const [projects, setProjects] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [selectedImage, setSelectedImage] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    dispatch(checkAuth()).finally(() => setAuthCheckComplete(true))
  }, [dispatch])

  useEffect(() => {
    if (!selectedImage) return undefined
    const previewUrl = URL.createObjectURL(selectedImage)
    setForm((current) => ({ ...current, image: previewUrl }))
    return () => URL.revokeObjectURL(previewUrl)
  }, [selectedImage])

  useEffect(() => {
    if (authCheckComplete && !isAuthenticated) navigate('/admin/login')
  }, [authCheckComplete, isAuthenticated, navigate])

  useEffect(() => {
    if (!isAuthenticated) return undefined

    let isCurrent = true
    setIsLoading(true)
    setLoadError('')
    api.get('/admin/projects')
      .then(({ data }) => {
        if (!Array.isArray(data?.data)) {
          throw new Error('The projects response was not a list.')
        }
        if (isCurrent) setProjects(data.data)
      })
      .catch((error) => {
        console.error('Failed to load admin projects:', error)
        if (isCurrent) {
          setLoadError(error.response?.data?.message || 'Projects could not be loaded. Please try again.')
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [isAuthenticated])

  const openNewProjectForm = () => {
    setEditingId(null)
    setSelectedImage(null)
    setForm(emptyForm)
    setSaveError('')
    setIsFormOpen(true)
  }

  const openEditProjectForm = (project) => {
    setEditingId(project.id)
    setSelectedImage(null)
    setForm(formFromProject(project))
    setSaveError('')
    setIsFormOpen(true)
  }

  const updateForm = (event) => {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const selectImage = (event) => {
    const file = event.target.files?.[0]
    if (file) setSelectedImage(file)
  }

  const reloadProjects = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const { data } = await api.get('/admin/projects')
      if (!Array.isArray(data?.data)) {
        throw new Error('The projects response was not a list.')
      }
      setProjects(data.data)
      return true
    } catch (error) {
      console.error('Failed to refresh admin projects:', error)
      setLoadError(error.response?.data?.message || 'Projects could not be loaded. Please try again.')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const saveProject = async (event) => {
    event.preventDefault()
    setIsSaving(true)
    setSaveError('')
    setNotice('')

    const payload = {
      ...form,
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      siteURL: form.siteURL.trim() || null,
      challenge: form.challenge.trim() || null,
      solution: form.solution.trim() || null,
      results: form.results.trim() || null,
    }
    delete payload.image

    const formData = new FormData()
    formData.append('projectData', JSON.stringify(payload))
    if (selectedImage) formData.append('imageFile', selectedImage)

    try {
      if (editingId) {
        await api.patch(`/admin/projects/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      } else {
        await api.post('/admin/projects', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }
      setIsFormOpen(false)
      setSelectedImage(null)
      const refreshed = await reloadProjects()
      setNotice(
        refreshed
          ? (editingId ? 'Project updated.' : 'Project saved.')
          : 'Your changes were saved, but the project list could not be refreshed.',
      )
    } catch (error) {
      console.error('Failed to save project:', error)
      setSaveError(error.response?.data?.message || 'The project could not be saved. Please review the fields and try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/admin/login')
  }

  const handleTabChange = (tab) => {
    if (tab === 'blogs') navigate('/admin/blogs')
    else if (tab !== 'projects') navigate('/admin/dashboard')
  }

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
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#0F172A]/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close admin menu"
        />
      )}
      <div className={sidebarOpen ? 'fixed inset-y-0 left-0 z-50 lg:static' : 'fixed inset-y-0 left-0 z-50 -translate-x-full lg:static lg:translate-x-0'}>
        <AdminSidebar
          user={user}
          activeTab="projects"
          isOpen={sidebarOpen}
          onTabChange={handleTabChange}
          onLogout={handleLogout}
        />
      </div>

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-4 py-3 shadow-sm backdrop-blur-sm md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              className="rounded-lg p-2 text-[#475569] hover:bg-[#F1F5F9] lg:hidden"
              aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}
            >
              {sidebarOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
            </button>
            <h1 className="text-lg font-semibold">Projects & case studies</h1>
          </div>
          <a href="/" className="text-xs font-medium text-[#0D6D63] hover:text-[#0b5c53]">View Site →</a>
        </header>

        <div className="mx-auto max-w-6xl p-4 md:p-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-sm font-medium text-[#0D6D63]">Portfolio</p>
              <h2 className="text-2xl font-bold text-[#0F172A]">Manage your work</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#64748B]">
                Add a project once, then publish it to the portfolio. Featured projects also appear in the homepage case studies.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProjectForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6D63] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0b5c53]"
            >
              <FiPlus className="h-4 w-4" />
              Add a project
            </button>
          </div>

          {notice && (
            <p role="status" className="mb-5 rounded-xl border border-[#0D6D63]/20 bg-white px-4 py-3 text-sm text-[#0D6D63]">
              {notice}
            </p>
          )}
          {loadError && (
            <div role="alert" className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700">
              <span>{loadError}</span>
              <button type="button" onClick={reloadProjects} className="shrink-0 font-semibold underline">Try again</button>
            </div>
          )}

          <section aria-label="Managed projects" className="space-y-3">
            {isLoading ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
                Loading projects…
              </div>
            ) : projects.length === 0 && !loadError ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0D6D63]/10 text-[#0D6D63]">
                  <FiLayers className="h-6 w-6" />
                </span>
                <h3 className="text-lg font-semibold">Add your first project</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#64748B]">
                  Your existing portfolio stays as it is. New entries added here can be drafted, published, and featured as case studies.
                </p>
                <button
                  type="button"
                  onClick={openNewProjectForm}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0D6D63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b5c53]"
                >
                  <FiPlus className="h-4 w-4" />
                  Add a project
                </button>
              </div>
            ) : projects.map((project) => (
              <article key={project.id} className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                <img
                  src={project.image}
                  alt=""
                  className="h-20 w-24 shrink-0 rounded-lg bg-[#F1F5F9] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#0D6D63]">{project.category}</span>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      project.status === 'PUBLISHED'
                        ? 'bg-[#0D6D63]/10 text-[#0D6D63]'
                        : project.status === 'ARCHIVED'
                          ? 'bg-[#F1F5F9] text-[#64748B]'
                          : 'bg-amber-50 text-amber-700'
                    }`}>
                      {project.status === 'PUBLISHED' ? 'Published' : project.status === 'ARCHIVED' ? 'Archived' : 'Draft'}
                    </span>
                    {project.isFeatured && (
                      <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-medium text-[#475569]">Featured case study</span>
                    )}
                    {project.comingSoon && (
                      <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-medium text-[#475569]">Coming soon</span>
                    )}
                  </div>
                  <h3 className="truncate text-base font-semibold">{project.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-[#64748B]">{project.shortDescription}</p>
                  <p className="mt-2 text-xs text-[#94A3B8]">Updated {formatDate(project.updatedAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openEditProjectForm(project)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#0D6D63] hover:text-[#0D6D63]"
                >
                  <FiEdit className="h-4 w-4" />
                  Edit
                </button>
              </article>
            ))}
          </section>
        </div>
      </main>

      {isFormOpen && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0F172A]/60 p-3 sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-form-title"
            className="mx-auto my-2 max-w-3xl rounded-2xl bg-white shadow-[0_25px_70px_rgba(15,23,42,0.25)] sm:my-8"
          >
            <div className="flex items-start justify-between border-b border-[#E2E8F0] p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0D6D63]">Portfolio entry</p>
                <h2 id="project-form-title" className="mt-1 text-xl font-bold text-[#0F172A]">
                  {editingId ? 'Edit project' : 'Add a project'}
                </h2>
                <p className="mt-1 text-sm text-[#64748B]">Use the same details visitors will see on the public portfolio.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false)
                  setSelectedImage(null)
                }}
                className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]"
                aria-label="Close project form"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveProject} className="space-y-6 p-5 sm:p-6">
              {saveError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>
              )}

              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-[#0F172A]">Project details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#334155]">
                    Project name <span className="text-[#0D6D63]">*</span>
                    <input
                      name="title"
                      value={form.title}
                      onChange={updateForm}
                      required
                      maxLength={120}
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                      placeholder="e.g. OldFox Tourism Platform"
                    />
                  </label>
                  <label className="block text-sm font-medium text-[#334155]">
                    Category <span className="text-[#0D6D63]">*</span>
                    <select
                      name="category"
                      value={form.category}
                      onChange={updateForm}
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    >
                      {categories.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-medium text-[#334155]">
                  Short description <span className="text-[#0D6D63]">*</span>
                  <textarea
                    name="shortDescription"
                    value={form.shortDescription}
                    onChange={updateForm}
                    required
                    rows={2}
                    maxLength={300}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="A concise summary shown on project cards."
                  />
                </label>
                <label className="block text-sm font-medium text-[#334155]">
                  Project details <span className="text-[#0D6D63]">*</span>
                  <textarea
                    name="detailedDescription"
                    value={form.detailedDescription}
                    onChange={updateForm}
                    required
                    rows={4}
                    maxLength={3000}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="Explain what was built and who it serves."
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="project-image" className="block text-sm font-medium text-[#334155]">
                      {editingId ? 'Replace project image from device' : 'Select project image from device'}
                      {!editingId && <span className="text-[#0D6D63]"> *</span>}
                    </label>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F5F9] text-[#94A3B8]">
                        {form.image
                          ? <img src={form.image} alt="Selected project preview" className="h-full w-full object-cover" />
                          : <FiImage className="h-6 w-6" />}
                      </div>
                      <input
                        id="project-image"
                        name="imageFile"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={selectImage}
                        required={!editingId}
                        className="min-w-0 w-full text-sm text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0D6D63]/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#0D6D63] hover:file:bg-[#0D6D63]/15"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      Choose a JPG, PNG, or WebP file up to 10 MB. {editingId ? 'Leave this empty to keep the current image.' : 'The image is uploaded securely to R2.'}
                    </p>
                  </div>
                  <label className="block text-sm font-medium text-[#334155]">
                    Live website (optional)
                    <input
                      name="siteURL"
                      type="url"
                      value={form.siteURL}
                      onChange={updateForm}
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                      placeholder="https://..."
                    />
                  </label>
                </div>
                <label className="block text-sm font-medium text-[#334155]">
                  Tags (comma-separated)
                  <input
                    name="tags"
                    value={form.tags}
                    onChange={updateForm}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="Website design, Booking, Rwanda"
                  />
                </label>
              </section>

              <section className="space-y-4 border-t border-[#E2E8F0] pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">Case study (optional)</h3>
                  <p className="mt-1 text-xs text-[#64748B]">These sections appear in the project details when provided.</p>
                </div>
                <label className="block text-sm font-medium text-[#334155]">
                  The challenge
                  <textarea
                    name="challenge"
                    value={form.challenge}
                    onChange={updateForm}
                    rows={2}
                    maxLength={2000}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="What problem needed to be solved?"
                  />
                </label>
                <label className="block text-sm font-medium text-[#334155]">
                  Our approach
                  <textarea
                    name="solution"
                    value={form.solution}
                    onChange={updateForm}
                    rows={2}
                    maxLength={2000}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="How did the team address it?"
                  />
                </label>
                <label className="block text-sm font-medium text-[#334155]">
                  The outcome
                  <textarea
                    name="results"
                    value={form.results}
                    onChange={updateForm}
                    rows={2}
                    maxLength={2000}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    placeholder="What changed for the client or users?"
                  />
                </label>
              </section>

              <section className="space-y-4 border-t border-[#E2E8F0] pt-5">
                <h3 className="text-sm font-semibold text-[#0F172A]">Publishing</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-[#334155]">
                    Visibility
                    <select
                      name="status"
                      value={form.status}
                      onChange={updateForm}
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D6D63] focus:ring-2 focus:ring-[#0D6D63]/15"
                    >
                      <option value="DRAFT">Draft — only visible in admin</option>
                      <option value="PUBLISHED">Published — visible on the website</option>
                      <option value="ARCHIVED">Archived — hidden from the website</option>
                    </select>
                  </label>
                  <div className="space-y-3 pt-1 sm:pt-7">
                    <label className="flex items-start gap-2.5 text-sm text-[#334155]">
                      <input
                        type="checkbox"
                        name="isFeatured"
                        checked={form.isFeatured}
                        onChange={updateForm}
                        className="mt-0.5 h-4 w-4 accent-[#0D6D63]"
                      />
                      <span><strong className="font-medium">Feature as a case study</strong><span className="mt-0.5 block text-xs text-[#64748B]">Adds this published project to the homepage case studies.</span></span>
                    </label>
                    <label className="flex items-center gap-2.5 text-sm text-[#334155]">
                      <input
                        type="checkbox"
                        name="comingSoon"
                        checked={form.comingSoon}
                        onChange={updateForm}
                        className="h-4 w-4 accent-[#0D6D63]"
                      />
                      Show a “Coming Soon” label
                    </label>
                  </div>
                </div>
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false)
                    setSelectedImage(null)
                  }}
                  className="rounded-lg border border-[#CBD5E1] px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-[#0D6D63] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5c53] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? 'Saving…' : editingId ? 'Save changes' : 'Save project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
