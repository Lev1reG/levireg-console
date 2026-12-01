import { describe, expect, it } from 'vitest'
import {
  budgetSearchSchema,
  balanceAfterOpening,
  cleanAmount,
  cleanSignedAmount,
  defaultWalletId,
  savedToast,
  sharePct,
  currentMonth,
  formatCompactRupiah,
  formatRupiah,
  formatSignedRupiah,
  formatTxDate,
  monthLabel,
  selectedMonth,
  summarySearch,
  todayJakarta,
  totalBalance,
  yearOptions,
} from './budget'

const parse = (search: unknown) => budgetSearchSchema.parse(search)

describe('budgetSearchSchema', () => {
  it('accepts valid values', () => {
    const category = '0b2c1f4e-5a6d-4c3b-8e7f-1a2b3c4d5e6f'
    const wallet = '1c3d2a5f-6b7e-4d4c-9f80-2b3c4d5e6f70'
    expect(
      parse({ month: '2026-10', category, wallet, page: 3, per_page: 50 }),
    ).toEqual({ month: '2026-10', category, wallet, page: 3, per_page: 50 })
  })

  it('falls back to defaults on bad values', () => {
    expect(
      parse({
        month: '2026-13',
        category: 'x',
        wallet: 'y',
        page: 0,
        per_page: 7,
      }),
    ).toEqual({
      month: undefined,
      category: undefined,
      wallet: undefined,
      page: 1,
      per_page: 20,
    })
    expect(parse({ month: 'abc', page: 'two' })).toMatchObject({
      month: undefined,
      page: 1,
    })
  })

  it('leaves an absent month undefined', () => {
    expect(parse({}).month).toBeUndefined()
  })
})

describe('Asia/Jakarta clock', () => {
  it('rolls over before UTC does', () => {
    const now = new Date('2026-11-30T18:00:00Z')
    expect(todayJakarta(now)).toBe('2026-12-01')
    expect(currentMonth(now)).toBe('2026-12')
  })

  it('stays on the same day just before the Jakarta boundary', () => {
    const now = new Date('2026-11-30T16:59:59Z')
    expect(todayJakarta(now)).toBe('2026-11-30')
    expect(currentMonth(now)).toBe('2026-11')
  })

  it('uses the current month only when none is selected', () => {
    const now = new Date('2026-11-15T00:00:00Z')
    expect(selectedMonth(undefined, now)).toBe('2026-11')
    expect(selectedMonth('2026-02', now)).toBe('2026-02')
  })
})

describe('yearOptions', () => {
  it('covers current year -5 to +1', () => {
    expect(yearOptions(2026, 2026)).toEqual([
      2021, 2022, 2023, 2024, 2025, 2026, 2027,
    ])
  })

  it('adds a selected year outside the range, in order', () => {
    expect(yearOptions(2015, 2026)[0]).toBe(2015)
    expect(yearOptions(2040, 2026).at(-1)).toBe(2040)
    expect(yearOptions(2015, 2026)).toHaveLength(8)
  })
})

describe('formatting', () => {
  it('formats rupiah', () => {
    expect(formatRupiah(0)).toBe('Rp 0')
    expect(formatRupiah(1)).toBe('Rp 1')
    expect(formatRupiah(1000)).toBe('Rp 1.000')
    expect(formatRupiah(999_999_999_999)).toBe('Rp 999.999.999.999')
    expect(formatRupiah(-3_500_000)).toBe('-Rp 3.500.000')
  })

  it('signs amounts', () => {
    expect(formatSignedRupiah(3_500_000)).toBe('+ Rp 3.500.000')
    expect(formatSignedRupiah(-1000)).toBe('− Rp 1.000')
    expect(formatSignedRupiah(0)).toBe('Rp 0')
  })

  it('formats months and dates', () => {
    expect(monthLabel('2026-10')).toBe('October 2026')
    expect(formatTxDate('2026-11-28')).toBe('Nov 28, 2026')
  })
})

describe('cleanAmount', () => {
  it('keeps digits and drops leading zeros', () => {
    expect(cleanAmount('Rp 1.2a3')).toBe('123')
    expect(cleanAmount('007')).toBe('7')
    expect(cleanAmount('')).toBe('')
  })
})

describe('savedToast', () => {
  it('names the month only when outside the viewed one', () => {
    expect(savedToast('added', '2026-10-05', '2026-11')).toBe(
      'Transaction added in October 2026',
    )
    expect(savedToast('updated', '2026-11-05', '2026-11')).toBe(
      'Transaction updated',
    )
    expect(savedToast('added', '2026-10-05')).toBe('Transaction added')
  })
})

describe('formatCompactRupiah', () => {
  it.each([
    [0, '0'],
    [850, '850'],
    [94_000, '94k'],
    [15_500_000, '15.5M'],
    [12_000_000, '12M'],
    [2_300_000_000, '2.3B'],
    [999_950, '1M'],
    [-94_000, '−94k'],
  ])('%i -> %s', (n, out) => expect(formatCompactRupiah(n)).toBe(out))

  it('signs positives only on request', () => {
    expect(formatCompactRupiah(15_500_000, true)).toBe('+15.5M')
    expect(formatCompactRupiah(0, true)).toBe('0')
  })
})

describe('summarySearch', () => {
  const now = new Date('2026-11-15T05:00:00Z')

  it('keeps a valid day inside month', () => {
    expect(summarySearch({ month: '2026-10', day: '2026-10-05' }, now)).toEqual(
      { month: '2026-10', day: '2026-10-05' },
    )
  })

  it('drops bad or out-of-month days', () => {
    for (const day of ['x', '2026-02-31', '2026-09-05'])
      expect(summarySearch({ month: '2026-10', day }, now).day).toBeUndefined()
  })

  it('drops a bad month', () => {
    expect(summarySearch({ month: '2026-13' }, now).month).toBeUndefined()
  })

  it('checks day against the current month when month is absent', () => {
    expect(summarySearch({ day: '2026-11-03' }, now).day).toBe('2026-11-03')
    expect(summarySearch({ day: '2026-10-03' }, now).day).toBeUndefined()
  })
})

describe('cleanSignedAmount', () => {
  it('keeps digits and one leading minus', () => {
    expect(cleanSignedAmount('-1.500a')).toBe('-1500')
    expect(cleanSignedAmount('1-2')).toBe('12')
    expect(cleanSignedAmount('--5')).toBe('-5')
  })

  it('strips leading zeros after the sign', () => {
    expect(cleanSignedAmount('007')).toBe('7')
    expect(cleanSignedAmount('-007')).toBe('-7')
  })

  it('handles empty, lone minus and zero', () => {
    expect(cleanSignedAmount('')).toBe('')
    expect(cleanSignedAmount('abc')).toBe('')
    expect(cleanSignedAmount('-')).toBe('-')
    expect(cleanSignedAmount('0')).toBe('')
    expect(cleanSignedAmount('-0')).toBe('-')
  })
})

describe('balanceAfterOpening', () => {
  const wallet = { opening_balance: 100, balance: 250 }

  it('shifts the balance by the opening change', () => {
    expect(balanceAfterOpening(wallet, 300)).toBe(450)
    expect(balanceAfterOpening(wallet, 100)).toBe(250)
  })

  it('can go negative', () => {
    expect(balanceAfterOpening(wallet, -500)).toBe(-350)
  })

  it('handles an empty (0) opening', () => {
    expect(balanceAfterOpening(wallet, 0)).toBe(150)
  })
})

describe('totalBalance', () => {
  it('sums balances, negatives included', () => {
    expect(totalBalance([{ balance: 500 }, { balance: -200 }])).toBe(300)
    expect(totalBalance([{ balance: -1 }, { balance: -2 }])).toBe(-3)
  })

  it('is 0 for no wallets', () => {
    expect(totalBalance([])).toBe(0)
  })
})

describe('defaultWalletId', () => {
  const a = { id: 'a' }
  const b = { id: 'b' }

  it('keeps the last-used Wallet while it exists', () => {
    expect(defaultWalletId([a, b], 'b')).toBe('b')
    expect(defaultWalletId([a], 'a')).toBe('a')
  })

  it('falls back to the only Wallet', () => {
    expect(defaultWalletId([a], undefined)).toBe('a')
    expect(defaultWalletId([a], 'gone')).toBe('a')
  })

  it('is empty when the choice is ambiguous or there are no Wallets', () => {
    expect(defaultWalletId([a, b], undefined)).toBe('')
    expect(defaultWalletId([a, b], 'gone')).toBe('')
    expect(defaultWalletId([], 'a')).toBe('')
  })
})

describe('sharePct', () => {
  it('rounds to one decimal with a comma', () => {
    expect(sharePct(1_500_000, 2_207_000)).toBe('68')
    expect(sharePct(700_000, 2_207_000)).toBe('31,7')
    expect(sharePct(7_000, 2_207_000)).toBe('0,3')
    expect(sharePct(5, 5)).toBe('100')
  })

  it('never shows a nonzero share as 0', () => {
    expect(sharePct(1_000, 50_000_000)).toBe('<0,1')
  })

  it('is 0 for an empty part or total', () => {
    expect(sharePct(0, 100)).toBe('0')
    expect(sharePct(100, 0)).toBe('0')
  })
})
