import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { runWrite } from '#/lib/write'
import type { WritePolicy } from '#/lib/write'

// Real adapter for runWrite. Goes through useMutation so the router's global
// onError (401 redirect, 403 `me` refresh) still fires.
// `onBusyChange` lets a parent dialog lock itself while a write is in flight.
export function useWrite<TInput>(
  mutationFn: (input: TInput) => Promise<unknown>,
  policy: WritePolicy<TInput>,
  onBusyChange?: (busy: boolean) => void,
) {
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation({ mutationFn })
  const [pending, setPending] = useState(0)

  async function run(input: TInput) {
    setPending((n) => n + 1)
    onBusyChange?.(true)
    try {
      return await runWrite(
        { toast, queryClient },
        mutateAsync,
        // "Try again" goes through run() so busy is shown again.
        { ...policy, retry: policy.retry ?? ((i) => void run(i)) },
        input,
      )
    } finally {
      setPending((n) => n - 1)
      onBusyChange?.(false)
    }
  }

  return { run, busy: pending > 0 }
}
