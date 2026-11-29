import { useState } from 'react'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import { USERS_KEY } from '#/lib/users'

export type Action = 'approve' | 'reject'

type Input = { action: Action; username: string }

// Pessimistic approve/reject: a user stays busy until the ['users'] refetch settles.
export function useModeration() {
  const [busy, setBusy] = useState<Partial<Record<string, Action>>>({})

  const { run: write } = useWrite(
    ({ action, username }: Input) =>
      action === 'approve'
        ? api('post', '/api/v1/users/{username}/approve', {
            path: { username },
          })
        : api('post', '/api/v1/users/{username}/reject', {
            path: { username },
          }),
    {
      success: ({ action, username }) =>
        action === 'approve'
          ? `@${username} approved`
          : `@${username} rejected and deleted`,
      refresh: USERS_KEY,
      codes: ({ action, username }) => ({
        user_not_found: {
          kind: 'gone',
          message: `@${username} no longer exists. The row was removed.`,
        },
        user_not_pending: {
          kind: 'gone',
          message:
            action === 'approve'
              ? `@${username} was already approved. The row has been updated.`
              : `@${username} was already approved and can't be rejected. The row has been updated.`,
        },
        // The router refreshes `me`; the list refetch then 403s into No access.
        forbidden: { kind: 'refresh' },
      }),
      // Through run() so the row shows busy again.
      retry: (i) => void run(i.action, i.username),
    },
  )

  async function run(action: Action, username: string) {
    setBusy((b) => ({ ...b, [username]: action }))
    try {
      await write({ action, username })
    } finally {
      setBusy(({ [username]: _, ...rest }) => rest)
    }
  }

  return { busy, run }
}
