import { useRef } from 'react'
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
import { BUDGET_KEY, formatRupiah, formatTxDate } from '#/lib/budget'
import type { Transaction } from '#/lib/budget'

export function DeleteTransactionDialog({
  transaction,
  onClose,
}: {
  transaction: Transaction | null
  onClose: () => void
}) {
  // Keep the last transaction so the text doesn't blank during the close animation.
  const shown = useRef(transaction)
  if (transaction) shown.current = transaction
  const t = shown.current
  const cancelRef = useRef<HTMLButtonElement>(null)

  const { run, busy } = useWrite(
    (id: string) =>
      api('delete', '/api/v1/budget/transactions/{id}', { path: { id } }),
    {
      success: () => 'Transaction deleted',
      refresh: BUDGET_KEY,
      onDone: onClose,
      codes: {
        transaction_not_found: {
          kind: 'gone',
          message: 'This transaction no longer exists. The list was refreshed.',
        },
      },
    },
  )
  const confirm = () => {
    if (transaction) void run(transaction.id)
  }

  return (
    <AlertDialog
      open={transaction !== null}
      onOpenChange={(open) => !open && !busy && onClose()}
    >
      <AlertDialogContent initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
          <AlertDialogDescription>
            {t &&
              `${t.category.name} · ${formatTxDate(t.date)} · ${formatRupiah(t.amount)}. `}
            This transaction will be permanently deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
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
