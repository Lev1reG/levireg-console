import { z } from 'zod'

export const PER_PAGE_OPTIONS = [10, 20, 50, 100] as const

export const PAGING_DEFAULTS = { page: 1, per_page: 20 } as const

// Search shape shared by every paged list. Bad values fall back to defaults.
export const pagingShape = {
  page: z.number().int().min(1).catch(PAGING_DEFAULTS.page),
  per_page: z
    .number()
    .refine((n) => (PER_PAGE_OPTIONS as readonly number[]).includes(n))
    .catch(PAGING_DEFAULTS.per_page),
}

// Last page that has rows when the current page is past the end; else undefined.
export function lastPageIfPastEnd({
  data,
  meta,
}: {
  data: readonly unknown[]
  meta: { total: number; per_page: number }
}) {
  return data.length === 0 && meta.total > 0
    ? Math.ceil(meta.total / meta.per_page)
    : undefined
}

// Calls `go(lastPage)` when the page is past the end. A route loader passes a
// `throw redirect(...)`; a rendered list passes a navigate (see useStepBack).
export function stepBack(
  result: Parameters<typeof lastPageIfPastEnd>[0],
  go: (lastPage: number) => unknown,
) {
  const last = lastPageIfPastEnd(result)
  if (last) go(last)
}
