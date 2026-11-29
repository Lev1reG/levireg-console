import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { api, apiPage } from './api'
import { pagingShape } from './users'
import type { components } from './api.gen'

export type Category = components['schemas']['Category']
export type Direction = components['schemas']['Direction']

// Every budget query key starts with this, so one invalidation refreshes them all.
export const BUDGET_KEY = ['budget']

export const categoriesQuery = queryOptions({
  queryKey: [...BUDGET_KEY, 'categories'],
  queryFn: () => api('get', '/api/v1/budget/categories'),
})

export type Transaction = components['schemas']['Transaction']
export type MonthlySummary = components['schemas']['MonthlySummary']

const JAKARTA_OFFSET_MS = 7 * 3_600_000 // Asia/Jakarta is UTC+7, no DST
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

// Bad values fall back to defaults; /budget never shows an error page for them.
// An absent `month` means the current month (see selectedMonth).
export const budgetSearchSchema = z.object({
  month: z.string().regex(MONTH_RE).optional().catch(undefined),
  category: z.guid().optional().catch(undefined),
  ...pagingShape,
})

export type BudgetSearch = z.infer<typeof budgetSearchSchema>

export const BUDGET_DEFAULT_SEARCH = { page: 1, per_page: 20 } as const

// Today in Asia/Jakarta as YYYY-MM-DD. `now` is injectable for tests.
export const todayJakarta = (now = new Date()) =>
  new Date(now.getTime() + JAKARTA_OFFSET_MS).toISOString().slice(0, 10)

export const currentMonth = (now = new Date()) => todayJakarta(now).slice(0, 7)

export const selectedMonth = (month: string | undefined, now?: Date) =>
  month ?? currentMonth(now)

// Current year -5 to +1, plus the selected year when it falls outside.
export function yearOptions(selectedYear: number, currentYear: number) {
  const years = Array.from({ length: 7 }, (_, i) => currentYear - 5 + i)
  if (!years.includes(selectedYear)) {
    years.push(selectedYear)
    years.sort((a, b) => a - b)
  }
  return years
}

const monthName = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  timeZone: 'UTC',
})
const txDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

const utcDate = (ym: string, day = 1) =>
  new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, day))

export const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) =>
  String(i + 1).padStart(2, '0'),
)
export const monthNameOf = (mm: string) =>
  monthName.format(utcDate(`2000-${mm}`))

// "2026-10" -> "October 2026"
export const monthLabel = (ym: string) =>
  `${monthName.format(utcDate(ym))} ${ym.slice(0, 4)}`

// "2026-11-28" -> "Nov 28, 2026"
export const formatTxDate = (date: string) =>
  txDate.format(utcDate(date.slice(0, 7), +date.slice(8, 10)))

export const grouped = (n: number) =>
  Math.abs(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// "Rp 3.500.000"; negative: "-Rp 1.000"
export const formatRupiah = (n: number) => `${n < 0 ? '-' : ''}Rp ${grouped(n)}`

// "+ Rp 3.500.000", "− Rp 1.000" (U+2212), zero stays unsigned.
export const formatSignedRupiah = (n: number) =>
  n === 0 ? formatRupiah(0) : `${n > 0 ? '+' : '−'} Rp ${grouped(n)}`

export const summaryQuery = (month: string) =>
  queryOptions({
    queryKey: [...BUDGET_KEY, 'summary', month],
    queryFn: () => api('get', '/api/v1/budget/summary', { query: { month } }),
  })

export const transactionsQuery = (
  month: string,
  { category, page, per_page }: BudgetSearch,
) =>
  queryOptions({
    queryKey: [
      ...BUDGET_KEY,
      'transactions',
      month,
      { category, page, perPage: per_page },
    ],
    queryFn: () =>
      apiPage('get', '/api/v1/budget/transactions', {
        query: { month, category_id: category, page, per_page },
      }),
  })

export const AMOUNT_MAX = 999_999_999_999
export const NOTE_MAX = 255

// Digits only, no leading zeros ("007" -> "7"); the input stores this string.
export const cleanAmount = (s: string) =>
  s.replace(/\D/g, '').replace(/^0+/, '')

// Success toast; names the month when the date is outside the viewed one.
export const savedToast = (
  verb: 'added' | 'updated',
  date: string,
  viewedMonth?: string,
) =>
  viewedMonth && date.slice(0, 7) !== viewedMonth
    ? `Transaction ${verb} in ${monthLabel(date.slice(0, 7))}`
    : `Transaction ${verb}`

// "Edit transaction: Food, Nov 28, 2026"
export const txLabel = (verb: string, t: Transaction) =>
  `${verb} transaction: ${t.category.name}, ${formatTxDate(t.date)}`
