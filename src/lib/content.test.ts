import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { runWrite } from './write'
import {
  COLLECTIONS,
  CONTENT_CODES,
  CONTENT_KEY,
  emptyForm,
  formToInput,
  itemToForm,
  validateForm,
  COLLECTION_SLUGS,
  educationRow,
  heroToInput,
  isCollectionSlug,
  validateHero,
  journeyRow,
  projectRow,
  publishSummary,
  reorder,
  workExperienceRow,
} from './content'
import type { CollectionSlug } from './content'
import type { components } from './api.gen'

type Item = components['schemas']['ContentItem']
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

const items: Record<CollectionSlug, Item> = {
  'work-experiences': {
    id,
    company: 'Acme',
    position: 'Engineer',
    period: '2020',
    description: 'd',
    link: null,
    employment_type: 'Contract',
  },
  education: {
    id,
    university: 'U',
    degree: 'B',
    period: '2016',
    link: 'https://u.test',
  },
  projects: {
    id,
    title: 'T',
    description: 'd',
    link: null,
    technologies: ['Go'],
  },
  journey: { id, title: 'T', description: 'd', period: '2015' },
}

describe('item <-> form <-> input', () => {
  for (const slug of COLLECTION_SLUGS) {
    it(`${slug} round-trips`, () => {
      const { fields } = COLLECTIONS[slug]
      const item = items[slug]
      const input = formToInput(fields, itemToForm(fields, item))
      const { id: _id, ...rest } = item
      // A null link comes back as "" (clears it on PATCH); all else is equal.
      expect(input).toEqual({
        ...rest,
        ...('link' in rest ? { link: rest.link ?? '' } : {}),
      })
    })
  }

  it('shows a null link as empty and sends an emptied link as ""', () => {
    const { fields } = COLLECTIONS.projects
    const form = itemToForm(fields, items.projects)
    expect(form.link).toBe('')
    expect(formToInput(fields, { ...form, link: '  ' }).link).toBe('')
  })

  it('trims text and drops blank tags', () => {
    const { fields } = COLLECTIONS.projects
    expect(
      formToInput(fields, {
        title: ' T ',
        description: ' d ',
        link: '',
        technologies: [' Go ', ' '],
      }),
    ).toEqual({ title: 'T', description: 'd', link: '', technologies: ['Go'] })
  })

  it('empty form defaults employment type to the first option', () => {
    expect(emptyForm(COLLECTIONS['work-experiences'].fields)).toMatchObject({
      employment_type: 'Full-Time',
      company: '',
    })
  })
})

describe('validateForm', () => {
  it('requires every field but link, and at least one tag', () => {
    const { fields } = COLLECTIONS.projects
    expect(Object.keys(validateForm(fields, emptyForm(fields))).sort()).toEqual(
      ['description', 'technologies', 'title'],
    )
  })

  it('passes a complete item', () => {
    const { fields } = COLLECTIONS.education
    expect(validateForm(fields, itemToForm(fields, items.education))).toEqual(
      {},
    )
  })
})

describe('content write policies', () => {
  const apiError = (code: string, errors?: Record<string, string>) =>
    new AxiosError('fail', undefined, undefined, undefined, {
      status: 400,
      statusText: '',
      headers: {},
      config: {} as never,
      data: { code, errors },
    })
  const run = async (error: unknown) => {
    const calls: unknown[][] = []
    const deps = {
      toast: {
        success: (m: string) => calls.push(['success', m]),
        info: (m: string) => calls.push(['info', m]),
        error: (m: string) => calls.push(['error', m]),
      },
      queryClient: {
        invalidateQueries: (f?: { queryKey?: unknown }) => {
          calls.push(['refresh', f?.queryKey])
          return Promise.resolve()
        },
      },
    }
    await runWrite(
      deps,
      () => Promise.reject(error),
      {
        success: () => 'ok',
        refresh: CONTENT_KEY,
        onDone: () => calls.push(['done']),
        onFieldErrors: (e) => calls.push(['fields', e]),
        codes: CONTENT_CODES,
        validation: { fields: ['title'] },
      },
      'x',
    )
    return calls
  }

  it('internal_error shows in the sheet, no toast', async () => {
    expect(await run(apiError('internal_error'))).toEqual([
      ['fields', { form: 'Something went wrong. Nothing was saved.' }],
    ])
  })

  it('content_not_found toasts, refreshes the prefix, closes', async () => {
    expect(await run(apiError('content_not_found'))).toEqual([
      ['info', 'This item no longer exists. The list was refreshed.'],
      ['refresh', CONTENT_KEY],
      ['done'],
    ])
  })

  it('validation_failed maps to fields', async () => {
    expect(await run(apiError('validation_failed', { title: 'bad' }))).toEqual([
      ['fields', { title: 'bad' }],
    ])
  })
})

describe('reorder', () => {
  const ids = ['a', 'b', 'c', 'd']

  it('moves up and down one slot', () => {
    expect(reorder(ids, 'c', 1)).toEqual(['a', 'c', 'b', 'd'])
    expect(reorder(ids, 'b', 2)).toEqual(['a', 'c', 'b', 'd'])
  })

  it('moves to the first and last position', () => {
    expect(reorder(ids, 'd', 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(reorder(ids, 'a', 3)).toEqual(['b', 'c', 'd', 'a'])
  })

  it('returns the same array for a no-op or unknown move', () => {
    expect(reorder(ids, 'b', 1)).toBe(ids)
    expect(reorder(ids, 'a', -1)).toBe(ids)
    expect(reorder(ids, 'x', 2)).toBe(ids)
  })

  it('keeps every id exactly once and does not mutate the input', () => {
    for (const moved of ids)
      for (let to = -1; to <= ids.length; to++)
        expect([...reorder(ids, moved, to)].sort()).toEqual(ids)
    expect(ids).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('hero form', () => {
  it('trims phrases and description', () => {
    expect(heroToInput({ phrases: [' a ', 'b'], description: ' d ' })).toEqual({
      phrases: ['a', 'b'],
      description: 'd',
    })
  })

  it('accepts a valid hero', () => {
    expect(validateHero({ phrases: ['a'], description: 'd' })).toEqual({})
  })

  it('flags an empty list, blank phrases and a blank description', () => {
    expect(validateHero({ phrases: [], description: ' ' })).toEqual({
      phrases: 'Add at least one phrase.',
      description: 'Description is required.',
    })
    expect(validateHero({ phrases: ['a', ' '], description: 'd' })).toEqual({
      'phrases[1]': 'Phrase is required.',
    })
  })
})
