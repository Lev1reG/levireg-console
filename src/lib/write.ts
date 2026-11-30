import { apiCode, apiEnvelope } from './api'
import { errorMessage } from './error-message'
import type { Code } from './api'
import type { QueryClient, QueryKey } from '@tanstack/react-query'

// What the console does for one error code. 401 is never overridable (the
// router redirects); 403 is overridable only to `refresh`.
export type Reaction =
  | { kind: 'gone'; message: string } // info toast, refresh, close
  | { kind: 'field'; field: string; message: string; refresh?: QueryKey } // via onFieldErrors, then refresh
  | { kind: 'info'; message: string; refresh?: QueryKey } // info toast, stay open
  | { kind: 'refresh'; key?: QueryKey } // refresh only

type CodeMap = Partial<Record<Code, Reaction>>

export type WriteDeps = {
  toast: {
    success: (message: string) => unknown
    info: (message: string) => unknown
    error: (
      message: string,
      opts: {
        duration: number
        action: { label: string; onClick: () => void }
      },
    ) => unknown
  }
  queryClient: Pick<QueryClient, 'invalidateQueries'>
}

export type WritePolicy<TInput> = {
  success: (input: TInput) => string
  // Query key refreshed after a write (and on `gone`).
  refresh: QueryKey
  // Close the dialog.
  onDone?: () => void
  onFieldErrors?: (errors: Record<string, string>) => void
  codes?: CodeMap | ((input: TInput) => CodeMap)
  // Fields a `validation_failed` response may name; `message` swaps the
  // server copy for local copy.
  validation?: {
    fields: readonly string[]
    message?: (field: string, server: string) => string
  }
  // What "Try again" does; defaults to re-running the same input.
  retry?: (input: TInput) => void
}

// Runs one write and its Write outcome. Resolves true on success, false on any
// failure; never throws. Order on success: toast, close, awaited refresh.
export async function runWrite<TInput>(
  deps: WriteDeps,
  mutate: (input: TInput) => Promise<unknown>,
  policy: WritePolicy<TInput>,
  input: TInput,
): Promise<boolean> {
  const { toast, queryClient } = deps
  const refresh = (key: QueryKey = policy.refresh) =>
    queryClient.invalidateQueries({ queryKey: key })

  try {
    await mutate(input)
  } catch (error) {
    await fail(error)
    return false
  }
  toast.success(policy.success(input))
  policy.onDone?.()
  await refresh()
  return true

  async function fail(error: unknown) {
    const code = apiCode(error)
    if (code === 'unauthorized') return
    const codes =
      typeof policy.codes === 'function' ? policy.codes(input) : policy.codes
    const reaction = code && codes?.[code]

    if (code === 'forbidden') {
      if (reaction && reaction.kind === 'refresh') await refresh(reaction.key)
      return
    }
    if (reaction) {
      switch (reaction.kind) {
        case 'gone':
          toast.info(reaction.message)
          await refresh()
          policy.onDone?.()
          return
        case 'field':
          policy.onFieldErrors?.({ [reaction.field]: reaction.message })
          if (reaction.refresh) await refresh(reaction.refresh)
          return
        case 'info':
          toast.info(reaction.message)
          if (reaction.refresh) await refresh(reaction.refresh)
          return
        case 'refresh':
          await refresh(reaction.key)
          return
      }
    }
    if (code === 'validation_failed' && policy.validation) {
      const { fields, message } = policy.validation
      const all = Object.entries(apiEnvelope(error)?.errors ?? {})
      const known = all.filter(([k]) => fields.includes(k))
      if (known.length > 0)
        policy.onFieldErrors?.(
          Object.fromEntries(
            known.map(([k, m]) => [k, message ? message(k, m) : m]),
          ),
        )
      // An unknown field means client and contract disagree: say so.
      if (known.length === all.length && known.length > 0) return
    }
    toast.error(errorMessage(error), {
      duration: Infinity,
      action: {
        label: 'Try again',
        onClick: () =>
          policy.retry
            ? policy.retry(input)
            : void runWrite(deps, mutate, policy, input),
      },
    })
  }
}
