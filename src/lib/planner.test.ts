import { describe, expect, it } from 'vitest'
import {
  clearAmounts,
  cleanPct,
  fillRest,
  plan,
  setAmount,
  setPct,
  template503020,
} from './planner'
import type { Allocation } from './planner'

const row = (o: Partial<Allocation>): Allocation => ({
  id: 'x',
  name: 'n',
  by: 'amount',
  amount: '',
  pct: '',
  ...o,
})

describe('plan', () => {
  it('computes fixed and percent rows against the salary', () => {
    const p = plan(10_000_000, [
      row({ id: 'a', by: 'amount', amount: '2500000' }),
      row({ id: 'b', by: 'pct', pct: '20' }),
    ])
    expect(p.rows).toEqual([
      { id: 'a', amount: 2_500_000, pct: 25 },
      { id: 'b', amount: 2_000_000, pct: 20 },
    ])
    expect(p.total).toBe(4_500_000)
    expect(p.totalPct).toBe(45)
    expect(p.remaining).toBe(5_500_000)
    expect(p.over).toBe(false)
    expect(p.scale).toBe(10_000_000)
  })

  it('percent rows follow the salary, fixed rows stay', () => {
    const rows = [
      row({ id: 'a', by: 'amount', amount: '1000000' }),
      row({ id: 'b', by: 'pct', pct: '10' }),
    ]
    const p = plan(20_000_000, rows)
    expect(p.rows.map((r) => r.amount)).toEqual([1_000_000, 2_000_000])
  })

  it('flags over-allocation and scales to the total', () => {
    const p = plan(1_000_000, [row({ by: 'amount', amount: '1500000' })])
    expect(p.over).toBe(true)
    expect(p.remaining).toBe(-500_000)
    expect(p.scale).toBe(1_500_000)
  })

  it('rounds amounts to whole rupiah and percents to one decimal', () => {
    const p = plan(1_000_000, [
      row({ id: 'a', by: 'pct', pct: '33.333' }),
      row({ id: 'b', by: 'amount', amount: '123457' }),
    ])
    expect(p.rows[0]).toEqual({ id: 'a', amount: 333_330, pct: 33.3 })
    expect(p.rows[1].pct).toBe(12.3)
  })

  it('does not divide by zero without a salary', () => {
    const p = plan(0, [
      row({ id: 'a', by: 'amount', amount: '500' }),
      row({ id: 'b', by: 'pct', pct: '50' }),
    ])
    expect(p.rows).toEqual([
      { id: 'a', amount: 500, pct: 0 },
      { id: 'b', amount: 0, pct: 50 },
    ])
    expect(p.totalPct).toBe(0)
  })
})

describe('fillRest', () => {
  it('adds Remaining to the row and makes it fixed', () => {
    const rows = [
      row({ id: 'a', by: 'pct', pct: '50' }),
      row({ id: 'b', by: 'amount', amount: '1000000' }),
    ]
    const next = fillRest(10_000_000, rows, 'b')
    expect(next[1]).toMatchObject({ by: 'amount', amount: '5000000' })
    expect(plan(10_000_000, next).remaining).toBe(0)
  })

  it('never goes below zero', () => {
    const rows = [
      row({ id: 'a', by: 'amount', amount: '100' }),
      row({ id: 'b', by: 'amount', amount: '200' }),
    ]
    expect(fillRest(50, rows, 'a')[0].amount).toBe('0')
  })
})

describe('transforms', () => {
  it('50/30/20 template', () => {
    const t = template503020()
    expect(t.map((r) => [r.name, r.by, r.pct])).toEqual([
      ['Needs', 'pct', '50'],
      ['Wants', 'pct', '30'],
      ['Savings', 'pct', '20'],
    ])
    expect(new Set(t.map((r) => r.id)).size).toBe(3)
  })

  it('clearAmounts keeps names', () => {
    const [r] = clearAmounts([row({ name: 'Rent', amount: '5', pct: '2' })])
    expect(r).toMatchObject({ name: 'Rent', amount: '', pct: '' })
  })

  it('typing a field switches the mode', () => {
    expect(setAmount(row({ by: 'pct' }), 'Rp 1.2a')).toMatchObject({
      by: 'amount',
      amount: '12',
    })
    expect(setPct(row({}), '15')).toMatchObject({ by: 'pct', pct: '15' })
  })
})

describe('cleanPct', () => {
  it('accepts comma or dot and a single decimal point', () => {
    expect(cleanPct('12,5')).toBe('12.5')
    expect(cleanPct('12.5')).toBe('12.5')
    expect(cleanPct('1.2.3')).toBe('1.23')
    expect(cleanPct('a1b')).toBe('1')
  })
})
