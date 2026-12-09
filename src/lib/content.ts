import { queryOptions } from '@tanstack/react-query'
import { api } from './api'
import { formatDate } from './format'
import type { components } from './api.gen'

type Schemas = components['schemas']

// Content is editable elsewhere; never render a non-http(s) link as clickable.
const safeLink = (l: string | null) => (l && /^https?:\/\//i.test(l) ? l : null)

export type Row = {
  id: string
  title: string
  subtitle?: string
  chip?: string
  meta?: string
  link: string | null
}

export const workExperienceRow = (w: Schemas['WorkExperience']): Row => ({
  id: w.id,
  title: w.position,
  subtitle: w.company,
  chip: w.employment_type,
  meta: w.period,
  link: safeLink(w.link),
})

export const educationRow = (e: Schemas['Education']): Row => ({
  id: e.id,
  title: e.degree,
  subtitle: e.university,
  meta: e.period,
  link: safeLink(e.link),
})

export const projectRow = (p: Schemas['Project']): Row => ({
  id: p.id,
  title: p.title,
  subtitle: p.description,
  chip: p.technologies.join(' · '),
  link: safeLink(p.link),
})

export const journeyRow = (m: Schemas['Milestone']): Row => ({
  id: m.id,
  title: m.title,
  subtitle: m.description,
  meta: m.period,
  link: null,
})

function entry<T>(
  label: string,
  list: () => Promise<T[]>,
  row: (item: T) => Row,
) {
  return { label, load: async () => (await list()).map(row) }
}

export const COLLECTIONS = {
  'work-experiences': entry(
    'Work experience',
    () => api('get', '/api/v1/content/work-experiences'),
    workExperienceRow,
  ),
  education: entry(
    'Education',
    () => api('get', '/api/v1/content/education'),
    educationRow,
  ),
  projects: entry(
    'Projects',
    () => api('get', '/api/v1/content/projects'),
    projectRow,
  ),
  journey: entry(
    'Journey',
    () => api('get', '/api/v1/content/journey'),
    journeyRow,
  ),
}

export type CollectionSlug = keyof typeof COLLECTIONS
export const COLLECTION_SLUGS = Object.keys(COLLECTIONS) as CollectionSlug[]

export const isCollectionSlug = (s: string): s is CollectionSlug =>
  Object.hasOwn(COLLECTIONS, s)

export const collectionQuery = (slug: CollectionSlug) =>
  queryOptions({
    queryKey: ['content', slug],
    queryFn: COLLECTIONS[slug].load,
  })

// Status is a Superadmin-only endpoint; callers gate with `enabled`.
// No polling: it refreshes after a Publish and on remount.
export const publishStatusQuery = queryOptions({
  queryKey: ['content', 'publish'],
  queryFn: () => api('get', '/api/v1/content/publish'),
})

export function publishSummary(
  s: Schemas['PublishStatus'],
  fmt: (iso: string) => string = formatDate,
) {
  return {
    unpublished: s.unpublished_changes,
    headline: s.unpublished_changes ? 'Unpublished changes' : 'Up to date',
    changed: s.changed_at
      ? `Last edit ${fmt(s.changed_at)}`
      : 'No edits recorded',
    published: s.published_at
      ? `Last published ${fmt(s.published_at)}`
      : 'Never published',
  }
}
