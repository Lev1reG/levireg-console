import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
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
import { api, apiCode } from '#/lib/api'
import { BUDGET_KEY, formatRupiah, formatTxDate } from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { errorMessage } from '#/lib/error-message'

export function DeleteTransactionDialog({
  transaction,
  onClose,
}: {
  transaction: Transaction | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  // Keep the last transaction so the text doesn't blank during the close animation.
  const shown = useRef(transaction)
  if (transaction) shown.current = transaction
  const t = shown.current
  const cancelRef = useRef<HTMLButtonElement>(null)

  const del = useMutation({
    mutationFn: (id: string) =>
      api('delete', '/api/v1/budget/transactions/{id}', { path: { id } }),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: BUDGET_KEY })

  const confirm = async () => {
    if (!transaction) return
    try {
      await del.mutateAsync(transaction.id)
      toast.success('Transaction deleted')
      void refresh()
      onClose()
    } catch (e) {
      const code = apiCode(e)
      if (code === 'transaction_not_found') {
        toast.info('This transaction no longer exists. The list was refreshed.')
        void refresh()
        onClose()
      } else if (code !== 'unauthorized' && code !== 'forbidden')
        toast.error(errorMessage(e), {
          duration: Infinity,
          action: { label: 'Try again', onClick: () => void confirm() },
        })
    }
  }

  return (
    <AlertDialog
      open={transaction !== null}
      onOpenChange={(open) => !open && !del.isPending && onClose()}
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
          <AlertDialogCancel ref={cancelRef} disabled={del.isPending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={del.isPending}
            onClick={() => void confirm()}
          >
            {del.isPending ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
