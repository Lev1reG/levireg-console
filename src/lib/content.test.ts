import { describe, expect, it } from 'vitest'
import {
  COLLECTIONS,
  COLLECTION_SLUGS,
  educationRow,
  isCollectionSlug,
  journeyRow,
  projectRow,
  publishSummary,
  workExperienceRow,
} from './content'

const id = '1'
const fmt = (iso: string) => `<${iso}>`

describe('collection registry', () => {
  it('has exactly the four collections', () => {
    expect(COLLECTION_SLUGS).toEqual([
      'work-experiences',
      'education',
      'projects',
      'journey',
    ])
    expect(Object.keys(COLLECTIONS).sort()).toEqual(
      [...COLLECTION_SLUGS].sort(),
    )
  })

  it('recognises slugs', () => {
    expect(isCollectionSlug('projects')).toBe(true)
    expect(isCollectionSlug('hero')).toBe(false)
    expect(isCollectionSlug('toString')).toBe(false)
  })
})

describe('row summaries', () => {
  it('work experience', () => {
    expect(
      workExperienceRow({
        id,
        company: 'Acme',
        position: 'Engineer',
        period: '2020 - 2022',
        description: 'x',
        link: 'https://acme.test',
        employment_type: 'Full-Time',
      }),
    ).toEqual({
      id,
      title: 'Engineer',
      subtitle: 'Acme',
      chip: 'Full-Time',
      meta: '2020 - 2022',
      link: 'https://acme.test',
    })
  })

  it('education', () => {
    expect(
      educationRow({
        id,
        university: 'Uni',
        degree: 'BSc',
        period: '2016',
        link: null,
      }),
    ).toEqual({
      id,
      title: 'BSc',
      subtitle: 'Uni',
      meta: '2016',
      link: null,
    })
  })

  it('project', () => {
    expect(
      projectRow({
        id,
        title: 'Site',
        description: 'desc',
        link: null,
        technologies: ['Go', 'React'],
      }),
    ).toEqual({
      id,
      title: 'Site',
      subtitle: 'desc',
      chip: 'Go · React',
      link: null,
    })
  })

  it('milestone', () => {
    expect(
      journeyRow({ id, title: 'Start', description: 'd', period: '2015' }),
    ).toEqual({ id, title: 'Start', subtitle: 'd', meta: '2015', link: null })
  })
})

describe('publishSummary', () => {
  it('unpublished changes', () => {
    expect(
      publishSummary(
        { unpublished_changes: true, changed_at: 'c', published_at: 'p' },
        fmt,
      ),
    ).toEqual({
      unpublished: true,
      headline: 'Unpublished changes',
      changed: 'Last edit <c>',
      published: 'Last published <p>',
    })
  })

  it('up to date', () => {
    const s = publishSummary(
      { unpublished_changes: false, changed_at: 'c', published_at: 'p' },
      fmt,
    )
    expect(s.unpublished).toBe(false)
    expect(s.headline).toBe('Up to date')
  })

  it('never published', () => {
    const s = publishSummary(
      { unpublished_changes: true, changed_at: 'c', published_at: null },
      fmt,
    )
    expect(s.unpublished).toBe(true)
    expect(s.published).toBe('Never published')
  })

  it('null timestamps', () => {
    const s = publishSummary(
      { unpublished_changes: false, changed_at: null, published_at: null },
      fmt,
    )
    expect(s.changed).toBe('No edits recorded')
    expect(s.published).toBe('Never published')
  })
})
