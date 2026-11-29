import { useEffect, useEffectEvent } from 'react'
import { lastPageIfPastEnd } from '#/lib/paging'
import type { stepBack } from '#/lib/paging'

// After a refetch empties the last page (approve, reject, delete), step back.
export function useStepBack(
  result: Parameters<typeof stepBack>[0],
  go: (lastPage: number) => unknown,
) {
  const last = lastPageIfPastEnd(result)
  const onPastEnd = useEffectEvent((page: number) => go(page))
  useEffect(() => {
    if (last) onPastEnd(last)
  }, [last])
}
