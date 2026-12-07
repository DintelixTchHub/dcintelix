import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Script from 'next/script'
import { FiArrowRight } from 'react-icons/fi'
import { createProjectUrl, extractProjectId } from '@/lib/project-url'
import { createSeoMetadata, socialShareImage } from '@/lib/seo-metadata'

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5003/api/v1/'
).replace(/\/+$/, '')

type ProjectRecord = {
  id: string
  title: string
  category: string
  shortDescription: string
  detailedDescription: string
  tags: string[]
  image: string
  siteURL?: string | null
  comingSoon: boolean
  challenge?: string | null
  solution?: string | null
  results?: string | null
  isFeatured?: boolean
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  createdAt?: string
  updatedAt?: string
}

type ProjectPageProps = {
  params: Promise<{ slug: string }>
}

async function getProject(id: string): Promise<ProjectRecord | null> {
  const response = await fetch(
    `${apiBaseUrl}/projects/${encodeURIComponent(id)}`,
    { next: { revalidate: 60 } },
  )
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Could not load project (${response.status})`)
  const result = await response.json()
  return result?.data || null
}

async function getProjectByUrlSlug(slug: string): Promise<ProjectRecord | null> {
  const id = extractProjectId(slug)
  if (id) {
    const directProject = await getProject(id)
    if (directProject) return directProject
  }

  const response = await fetch(`${apiBaseUrl}/projects`, {
    next: { revalidate: 300 },
  })
  if (!response.ok) return null
  const result = await response.json()
  if (!Array.isArray(result?.data)) return null

  return (result.data as ProjectRecord[]).find(
    (project) => createProjectUrl(project) === `/projects/${slug}`,
  ) || null
}

async function getRelatedProjects(project: ProjectRecord): Promise<ProjectRecord[]> {
  const response = await fetch(`${apiBaseUrl}/projects`, {
    next: { revalidate: 300 },
  })
  if (!response.ok) return []
  const result = await response.json()
  if (!Array.isArray(result?.data)) return []

  return (result.data as ProjectRecord[])
    .filter((item) => item.id !== project.id)
    .filter((item) => item.category === project.category)
    .slice(0, 3)
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const project = await getProjectByUrlSlug(slug)
  if (!project) return createSeoMetadata({
    title: 'Project Not Found',
    description: 'The requested DCintelix project could not be found.',
    url: `/projects/${encodeURIComponent(slug)}`,
  })

  const description =
    project.shortDescription?.trim() ||
    project.detailedDescription?.replace(/\s+/g, ' ').trim().slice(0, 160) ||
    `Discover ${project.title}, a project by DCintelix.`
  const url = createProjectUrl(project)

  return createSeoMetadata({
    title: `${project.title} - ${project.category}`,
    description,
    url,
    image: project.image || socialShareImage,
  })
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const project = await getProjectByUrlSlug(slug)
  if (!project) notFound()

  const relatedProjects = await getRelatedProjects(project)
  const canonicalUrl = `https://www.dcintelix.rw${createProjectUrl(project)}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description:
      project.shortDescription ||
      project.detailedDescription ||
      `${project.title} by DCintelix`,
    url: canonicalUrl,
    ...(project.image ? { image: project.image } : {}),
    creator: {
      '@type': 'Organization',
      name: 'DCintelix',
      url: 'https://www.dcintelix.rw',
    },
  }

  return (
    <>
      <Script
        id="project-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <main className="bg-white pt-16">
        <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
              <Link href="/" className="hover:text-[#0D6D63]">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/projects" className="hover:text-[#0D6D63]">Projects</Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#0F172A]" aria-current="page">{project.title}</span>
            </nav>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8 lg:py-20">
          <div className="max-w-4xl">
            <p className="mb-3 text-sm font-medium uppercase tracking-wider text-[#0D6D63]">
              {project.category}
            </p>
            <h1 className="text-4xl font-bold leading-tight text-[#0F172A] md:text-5xl">
              {project.title}
            </h1>
            {project.shortDescription && (
              <p className="mt-5 max-w-3xl text-lg leading-relaxed text-[#475569]">
                {project.shortDescription}
              </p>
            )}
          </div>

          {project.image && (
            <div className="mt-10 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <img
                src={project.image}
                alt={`${project.title} featured project`}
                className="h-[260px] w-full object-cover md:h-[480px] lg:h-[560px]"
              />
            </div>
          )}
        </section>

        {(project.detailedDescription || project.challenge || project.solution || project.results) && (
          <section className="border-y border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
              {project.detailedDescription && (
                <div className="mb-10 max-w-4xl">
                  <h2 className="mb-4 text-2xl font-bold text-[#0F172A]">Project overview</h2>
                  <p className="whitespace-pre-line text-base leading-8 text-[#475569]">
                    {project.detailedDescription}
                  </p>
                </div>
              )}

              <div className="grid gap-6 md:grid-cols-3">
                {project.challenge && (
                  <article className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                    <h2 className="mb-3 text-lg font-semibold text-[#0D6D63]">Challenge</h2>
                    <p className="leading-7 text-[#475569]">{project.challenge}</p>
                  </article>
                )}
                {project.solution && (
                  <article className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                    <h2 className="mb-3 text-lg font-semibold text-[#0D6D63]">Our approach</h2>
                    <p className="leading-7 text-[#475569]">{project.solution}</p>
                  </article>
                )}
                {project.results && (
                  <article className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                    <h2 className="mb-3 text-lg font-semibold text-[#0D6D63]">Outcome</h2>
                    <p className="leading-7 text-[#475569]">{project.results}</p>
                  </article>
                )}
              </div>
            </div>
          </section>
        )}

        {project.tags?.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <h2 className="mb-4 text-lg font-semibold text-[#0F172A]">Technologies & services</h2>
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span key={tag} className="rounded-lg bg-[#F1F5F9] px-3 py-1.5 text-sm text-[#475569]">
                  {tag}
                </span>
              ))}
            </div>
          </section>
        )}

        {relatedProjects.length > 0 && (
          <section className="bg-[#F8FAFC] py-14 md:py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <h2 className="mb-8 text-2xl font-bold text-[#0F172A] md:text-3xl">Related projects</h2>
              <div className="grid gap-6 md:grid-cols-3">
                {relatedProjects.map((related) => (
                  <Link
                    key={related.id}
                    href={createProjectUrl(related)}
                    className="group overflow-hidden rounded-xl border border-[#E2E8F0] bg-white transition-all hover:-translate-y-1 hover:shadow-xl"
                  >
                    {related.image && (
                      <img
                        src={related.image}
                        alt={related.title}
                        className="h-44 w-full object-cover"
                      />
                    )}
                    <div className="p-5">
                      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-[#0D6D63]">
                        {related.category}
                      </p>
                      <h3 className="font-semibold text-[#0F172A] group-hover:text-[#0D6D63]">
                        {related.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="bg-gradient-to-br from-[#0D6D63] to-[#07564F]">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-white">Planning a similar project?</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/80">
              Tell DCintelix what you want to build and discuss the right solution for your goals.
            </p>
            <Link
              href="/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-[#0D6D63]"
            >
              Start a project
              <FiArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </>
  )
}
