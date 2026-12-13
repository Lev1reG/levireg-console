import { queryOptions } from '@tanstack/react-query'
import { api } from './api'
import { formatDate } from './format'
import type { Code } from './api'
import type { components } from './api.gen'
import type { Reaction } from './write'

type Schemas = components['schemas']
export type Item = Schemas['ContentItem']
export type ContentItemInput = Schemas['ContentItemInput']

// Every Content query hangs off this prefix, so one refresh covers the
// collection lists and the publish status.
export const CONTENT_KEY = ['content'] as const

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

export type FieldKind = 'text' | 'textarea' | 'markdown' | 'select' | 'tags'
export type FieldSpec = {
  name: keyof ContentItemInput
  label: string
  kind: FieldKind
  required: boolean
  help?: string
}
// A form value is a string, or the tag list of `technologies`.
export type FormValues = Record<string, string | string[]>

export const EMPLOYMENT_TYPES = [
  'Full-Time',
  'Part-Time',
  'Internship',
  'Contract',
  'Freelance',
] as const satisfies readonly NonNullable<ContentItemInput['employment_type']>[]

const text = (name: FieldSpec['name'], label: string): FieldSpec => ({
  name,
  label,
  kind: 'text',
  required: true,
})
const textarea = (name: FieldSpec['name'], label: string): FieldSpec => ({
  name,
  label,
  kind: 'textarea',
  required: true,
})
const period: FieldSpec = {
  ...text('period', 'Period'),
  help: 'Free text, shown as typed.',
}
const link: FieldSpec = { ...text('link', 'Link'), required: false }

function entry<T extends Item>(
  label: string,
  singular: string,
  fields: FieldSpec[],
  list: () => Promise<T[]>,
  row: (item: T) => Row,
) {
  return {
    label,
    singular,
    fields,
    load: list as () => Promise<Item[]>,
    row: row as (item: Item) => Row,
  }
}

export const COLLECTIONS = {
  'work-experiences': entry(
    'Work experience',
    'work experience',
    [
      text('company', 'Company'),
      text('position', 'Position'),
      { ...text('employment_type', 'Employment type'), kind: 'select' },
      period,
      { ...textarea('description', 'Description'), kind: 'markdown' },
      link,
    ],
    () => api('get', '/api/v1/content/work-experiences'),
    workExperienceRow,
  ),
  education: entry(
    'Education',
    'education',
    [text('university', 'University'), text('degree', 'Degree'), period, link],
    () => api('get', '/api/v1/content/education'),
    educationRow,
  ),
  projects: entry(
    'Projects',
    'project',
    [
      text('title', 'Title'),
      textarea('description', 'Description'),
      { ...text('technologies', 'Technologies'), kind: 'tags' },
      link,
    ],
    () => api('get', '/api/v1/content/projects'),
    projectRow,
  ),
  journey: entry(
    'Journey',
    'milestone',
    [text('title', 'Title'), period, textarea('description', 'Description')],
    () => api('get', '/api/v1/content/journey'),
    journeyRow,
  ),
}

export type CollectionSlug = keyof typeof COLLECTIONS
export const COLLECTION_SLUGS = Object.keys(COLLECTIONS) as CollectionSlug[]

export const isCollectionSlug = (s: string): s is CollectionSlug =>
  Object.hasOwn(COLLECTIONS, s)

const isTags = (f: FieldSpec) => f.kind === 'tags'

export const emptyForm = (fields: FieldSpec[]): FormValues =>
  Object.fromEntries(
    fields.map((f) => [
      f.name,
      isTags(f) ? [] : f.kind === 'select' ? EMPLOYMENT_TYPES[0] : '',
    ]),
  )

// A `null` link (and any missing value) shows as empty.
export function itemToForm(fields: FieldSpec[], item: Item): FormValues {
  const source = item as Record<string, unknown>
  return Object.fromEntries(
    fields.map((f) => {
      const v = source[f.name]
      return [
        f.name,
        isTags(f)
          ? [...((v as string[] | undefined) ?? [])]
          : ((v as string | null) ?? ''),
      ]
    }),
  )
}

// Create and PATCH both send every field; an empty link is `""`, which clears it.
export function formToInput(
  fields: FieldSpec[],
  values: FormValues,
): ContentItemInput {
  return Object.fromEntries(
    fields.map((f) => {
      const v = values[f.name]
      return [
        f.name,
        Array.isArray(v) ? v.map((t) => t.trim()).filter(Boolean) : v.trim(),
      ]
    }),
  )
}

// Client-side required checks; the server stays the judge of everything else.
export function validateForm(
  fields: FieldSpec[],
  values: FormValues,
): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of fields) {
    if (!f.required) continue
    const v = values[f.name]
    const empty = Array.isArray(v) ? v.every((t) => !t.trim()) : !v.trim()
    if (empty)
      errors[f.name] = isTags(f)
        ? 'Add at least one technology.'
        : `${f.label} is required.`
  }
  return errors
}

// Moves `id` to index `to` (clamped), keeping every id exactly once. A no-op
// move (unknown id, same slot) returns `ids` itself so callers can skip the save.
export function reorder(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id)
  const target = Math.max(0, Math.min(ids.length - 1, to))
  if (from < 0 || from === target) return ids
  const next = ids.filter((i) => i !== id)
  next.splice(target, 0, id)
  return next
}

// Error code reactions shared by every Content write. `form` is the sheet's
// own alert, outside any field.
export const CONTENT_CODES: Partial<Record<Code, Reaction>> = {
  internal_error: {
    kind: 'field',
    field: 'form',
    message: 'Something went wrong. Nothing was saved.',
  },
  content_not_found: {
    kind: 'gone',
    message: 'This item no longer exists. The list was refreshed.',
  },
}

export type Hero = Schemas['Hero']

// Hero has no endpoint of its own: read it from the whole-Content response.
export const heroQuery = queryOptions({
  queryKey: [...CONTENT_KEY, 'hero'],
  queryFn: () => api('get', '/api/v1/content'),
  select: (c) => c.hero,
})

// The PUT trims every phrase and the description, so the form does too.
export const heroToInput = (v: Hero): Hero => ({
  phrases: v.phrases.map((p) => p.trim()),
  description: v.description.trim(),
})

// Keys match the form fields: `phrases[i]` per phrase, `phrases` for the
// list, `description`.
export function validateHero(v: Hero): Record<string, string> {
  const errors: Record<string, string> = {}
  if (v.phrases.length === 0) errors.phrases = 'Add at least one phrase.'
  v.phrases.forEach((p, i) => {
    if (!p.trim()) errors[`phrases[${i}]`] = 'Phrase is required.'
  })
  if (!v.description.trim()) errors.description = 'Description is required.'
  return errors
}

export const collectionQuery = (slug: CollectionSlug) =>
  queryOptions({
    queryKey: [...CONTENT_KEY, slug],
    queryFn: COLLECTIONS[slug].load,
  })

// Status is a Superadmin-only endpoint; callers gate with `enabled`.
// No polling: it refreshes after a Publish and on remount.
export const publishStatusQuery = queryOptions({
  queryKey: [...CONTENT_KEY, 'publish'],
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
