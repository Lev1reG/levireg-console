import { cleanAmount } from './budget'

// Fields hold the raw input strings; `by` says which one is the source.
export type Allocation = {
  id: string
  name: string
  by: 'amount' | 'pct'
  amount: string
  pct: string
}

export const NAME_MAX = 40

const round1 = (n: number) => Math.round(n * 10) / 10

export const parseAmount = (s: string) => Number(cleanAmount(s)) || 0

// Comma or dot as decimal separator; one decimal point kept, stored with a dot.
export function cleanPct(s: string) {
  const [int, ...rest] = s
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  return rest.length ? `${int}.${rest.join('')}` : int
}

// 12.5 -> "12,5"
export const pctLabel = (n: number | string) => String(n).replace('.', ',')

export const newAllocation = (): Allocation => ({
  id: crypto.randomUUID(),
  name: '',
  by: 'amount',
  amount: '',
  pct: '',
})

export const setAmount = (a: Allocation, raw: string): Allocation => ({
  ...a,
  by: 'amount',
  amount: cleanAmount(raw),
})

export const setPct = (a: Allocation, raw: string): Allocation => ({
  ...a,
  by: 'pct',
  pct: cleanPct(raw),
})

export function plan(salary: number, rows: Allocation[]) {
  const computed = rows.map((a) => {
    if (a.by === 'pct') {
      const pct = Number(a.pct) || 0
      return {
        id: a.id,
        amount: Math.round((salary * pct) / 100),
        pct: round1(pct),
      }
    }
    const amount = parseAmount(a.amount)
    return {
      id: a.id,
      amount,
      pct: salary > 0 ? round1((amount / salary) * 100) : 0,
    }
  })
  const total = computed.reduce((sum, r) => sum + r.amount, 0)
  const remaining = salary - total
  return {
    rows: computed,
    total,
    totalPct: salary > 0 ? round1((total / salary) * 100) : 0,
    remaining,
    remainingPct: salary > 0 ? round1((Math.abs(remaining) / salary) * 100) : 0,
    over: remaining < 0,
    // Over-allocated bars fill the track by the total, so they never overflow.
    scale: remaining < 0 ? total : salary,
  }
}

export function fillRest(salary: number, rows: Allocation[], id: string) {
  const { rows: computed, remaining } = plan(salary, rows)
  return rows.map((a, i) =>
    a.id === id
      ? {
          ...a,
          by: 'amount' as const,
          amount: String(Math.max(0, computed[i].amount + remaining)),
        }
      : a,
  )
}

export const template503020 = (): Allocation[] =>
  [
    ['Needs', '50'],
    ['Wants', '30'],
    ['Savings', '20'],
  ].map(([name, pct]) => ({ ...newAllocation(), name, by: 'pct', pct }))

export const clearAmounts = (rows: Allocation[]): Allocation[] =>
  rows.map((a) => ({ ...a, amount: '', pct: '' }))
