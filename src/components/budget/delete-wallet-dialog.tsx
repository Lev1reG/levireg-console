import { useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import { BUDGET_KEY } from '#/lib/budget'
import type { Wallet } from '#/lib/budget'

export function DeleteWalletDialog({
  wallet,
  onClose,
}: {
  wallet: Wallet | null
  onClose: () => void
}) {
  const [error, setError] = useState<string>()
  // Keep the last wallet so the text doesn't blank during the close animation.
  const shown = useRef(wallet)
  if (wallet) shown.current = wallet
  const w = shown.current
  const cancelRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    setError(undefined)
    onClose()
  }

  const { run, busy } = useWrite(
    (id: string) =>
      api('delete', '/api/v1/budget/wallets/{id}', { path: { id } }),
    {
      success: () => 'Wallet deleted',
      refresh: BUDGET_KEY,
      onDone: close,
      onFieldErrors: (e) => setError(Object.values(e)[0]),
      codes: {
        wallet_in_use: {
          kind: 'field',
          field: 'form',
          message:
            "This wallet has transactions, so it can't be deleted. Move those transactions to another wallet first.",
        },
        wallet_not_found: {
          kind: 'gone',
          message: 'This wallet no longer exists. The list was refreshed.',
        },
      },
    },
  )
  const confirm = () => {
    if (!wallet) return
    setError(undefined)
    void run(wallet.id)
  }

  return (
    <AlertDialog
      open={wallet !== null}
      onOpenChange={(open) => !open && !busy && close()}
    >
      <AlertDialogContent initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{w?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This wallet will be permanently deleted. Wallets with transactions
            can't be deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} disabled={busy}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={busy}
            onClick={confirm}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
