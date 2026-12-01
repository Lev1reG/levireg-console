import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { api, apiPage } from './api'
import { pagingShape } from './paging'
import type { components } from './api.gen'

export type Category = components['schemas']['Category']
export type Direction = components['schemas']['Direction']

// Every budget query key starts with this, so one invalidation refreshes them all.
export const BUDGET_KEY = ['budget']

export type Wallet = components['schemas']['Wallet']

export const walletsQuery = queryOptions({
  queryKey: [...BUDGET_KEY, 'wallets'],
  queryFn: () => api('get', '/api/v1/budget/wallets'),
})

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
  wallet: z.guid().optional().catch(undefined),
  ...pagingShape,
})

export type BudgetSearch = z.infer<typeof budgetSearchSchema>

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

// 12.5 -> "12,5"
export const pctLabel = (n: number | string) => String(n).replace('.', ',')

// Category share of `total`, one decimal: "31,7"; a nonzero share below 0,05 reads "<0,1".
export function sharePct(part: number, total: number) {
  if (part <= 0 || total <= 0) return '0'
  const v = Math.round((part / total) * 1000) / 10
  return v === 0 ? '<0,1' : pctLabel(v)
}

// "Rp 3.500.000"; negative: "-Rp 1.000"
export const formatRupiah = (n: number) => `${n < 0 ? '-' : ''}Rp ${grouped(n)}`

// "+ Rp 3.500.000", "− Rp 1.000" (U+2212), zero stays unsigned.
export const formatSignedRupiah = (n: number) =>
  n === 0 ? formatRupiah(0) : `${n > 0 ? '+' : '−'} Rp ${grouped(n)}`

// "+15.5M", "−94k", "12M", "850"; positives get "+" only when `signed`.
export function formatCompactRupiah(n: number, signed = false) {
  const sign = n < 0 ? '−' : signed && n > 0 ? '+' : ''
  const abs = Math.abs(n)
  const units = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ] as const
  for (const [i, [size, suffix]] of units.entries()) {
    if (abs < size) continue
    const v = Math.round((abs / size) * 10) / 10
    // 999.95k rounds up to 1000k: show it as 1M instead.
    if (v >= 1000 && i > 0) return `${sign}1${units[i - 1][1]}`
    return `${sign}${v}${suffix}`
  }
  return `${sign}${abs}`
}

const real = (day: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) === day

const summarySearchShape = z.object({
  month: z.string().regex(MONTH_RE).optional().catch(undefined),
  day: z.string().optional().catch(undefined),
})

export type SummarySearch = { month?: string; day?: string }

// Bad `month` or `day` become undefined, never an error page. A `day` outside
// the effective month is dropped. `now` is injectable for tests.
export function summarySearch(raw: unknown, now?: Date): SummarySearch {
  const { month, day } = summarySearchShape.parse(raw)
  const keep = day && real(day) && day.startsWith(selectedMonth(month, now))
  return { month, day: keep ? day : undefined }
}

// The Day shown: the URL's, else today when viewing the current month.
export const selectedDay = (month: string, day: string | undefined) =>
  day ?? (month === currentMonth() ? todayJakarta() : undefined)

export const summaryQuery = (month: string) =>
  queryOptions({
    queryKey: [...BUDGET_KEY, 'summary', month],
    queryFn: () => api('get', '/api/v1/budget/summary', { query: { month } }),
  })

export const transactionsQuery = (
  month: string,
  { category, wallet, page, per_page }: BudgetSearch,
) =>
  queryOptions({
    queryKey: [
      ...BUDGET_KEY,
      'transactions',
      month,
      { category, wallet, page, perPage: per_page },
    ],
    queryFn: () =>
      apiPage('get', '/api/v1/budget/transactions', {
        query: {
          month,
          category_id: category,
          wallet_id: wallet,
          page,
          per_page,
        },
      }),
  })

export const DAY_LIMIT = 100

// One Transaction date. shortcut: first 100 only, no paging UI; the panel
// links to /budget when meta.total exceeds it.
export const dayQuery = (date: string) =>
  queryOptions({
    queryKey: [...BUDGET_KEY, 'transactions', 'day', date],
    queryFn: () =>
      apiPage('get', '/api/v1/budget/transactions', {
        query: { date, per_page: DAY_LIMIT },
      }),
  })

export const AMOUNT_MAX = 999_999_999_999
export const NOTE_MAX = 255

// Digits only, no leading zeros ("007" -> "7"); the input stores this string.
export const cleanAmount = (s: string) =>
  s.replace(/\D/g, '').replace(/^0+/, '')

// Like cleanAmount, but keeps one leading minus ("-" alone stays while typing).
export const cleanSignedAmount = (s: string) => {
  const digits = cleanAmount(s)
  return s.startsWith('-') ? `-${digits}` : digits
}

// Wallet preselected in the Transaction dialog: the last-used one if it still
// exists, else the only Wallet, else empty.
export const defaultWalletId = (
  wallets: Pick<Wallet, 'id'>[],
  lastId: string | undefined,
) =>
  wallets.some((w) => w.id === lastId)
    ? lastId!
    : wallets.length === 1
      ? wallets[0].id
      : ''

// The Wallet balance if its Opening balance became `newOpening`.
export const balanceAfterOpening = (
  w: Pick<Wallet, 'opening_balance' | 'balance'>,
  newOpening: number,
) => newOpening + (w.balance - w.opening_balance)

export const totalBalance = (wallets: Pick<Wallet, 'balance'>[]) =>
  wallets.reduce((sum, w) => sum + w.balance, 0)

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
