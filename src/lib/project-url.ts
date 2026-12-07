export function createProjectSlug(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return slug || 'project'
}

export function createProjectUrl(
  project: { id: string | number; title: string },
): string {
  const id = String(project.id).trim()
  return id ? `/projects/${createProjectSlug(project.title)}-${encodeURIComponent(id)}` : '/projects'
}

export function extractProjectId(slug: string): string | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(slug)
    } catch {
      return slug
    }
  })()

  const uuidMatch = decoded.match(
    /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
  )
  if (uuidMatch) return uuidMatch[1]

  const segments = decoded.split('-')
  return segments.length > 1 ? segments.slice(-1)[0] : null
}
