import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { PAGING_DEFAULTS, pagingShape, stepBack } from './paging'

const meta = (total: number, per_page = 20) => ({ total, per_page })

describe('stepBack', () => {
  it('goes to the last page when the page is past the end', () => {
    const go: number[] = []
    stepBack({ data: [], meta: meta(45) }, (p) => void go.push(p))
    expect(go).toEqual([3])
  })

  it('stays when the page has rows or nothing matches', () => {
    const go: number[] = []
    stepBack({ data: [1], meta: meta(45) }, (p) => void go.push(p))
    stepBack({ data: [], meta: meta(0) }, (p) => void go.push(p))
    expect(go).toEqual([])
  })
})

describe('pagingShape', () => {
  const schema = z.object(pagingShape)

  it('falls back to PAGING_DEFAULTS on bad values', () => {
    expect(schema.parse({ page: 0, per_page: 7 })).toEqual(PAGING_DEFAULTS)
    expect(schema.parse({})).toEqual(PAGING_DEFAULTS)
  })

  it('accepts valid values', () => {
    expect(schema.parse({ page: 4, per_page: 50 })).toEqual({
      page: 4,
      per_page: 50,
    })
  })
})
