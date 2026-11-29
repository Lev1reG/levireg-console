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
import type { Category } from '#/lib/budget'

export function DeleteCategoryDialog({
  category,
  onClose,
}: {
  category: Category | null
  onClose: () => void
}) {
  const [error, setError] = useState<string>()
  // Keep the last category so the text doesn't blank during the close animation.
  const shown = useRef(category)
  if (category) shown.current = category
  const c = shown.current
  const cancelRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    setError(undefined)
    onClose()
  }

  const { run, busy } = useWrite(
    (id: string) =>
      api('delete', '/api/v1/budget/categories/{id}', { path: { id } }),
    {
      success: () => 'Category deleted',
      refresh: BUDGET_KEY,
      onDone: close,
      onFieldErrors: (e) => setError(Object.values(e)[0]),
      codes: {
        category_in_use: {
          kind: 'field',
          field: 'form',
          message: "This category has transactions, so it can't be deleted.",
        },
        category_not_found: {
          kind: 'gone',
          message: 'This category no longer exists. The list was refreshed.',
        },
      },
    },
  )
  const confirm = () => {
    if (!category) return
    setError(undefined)
    void run(category.id)
  }

  return (
    <AlertDialog
      open={category !== null}
      onOpenChange={(open) => !open && !busy && close()}
    >
      <AlertDialogContent initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{c?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This category will be permanently deleted. Categories with
            transactions can't be deleted.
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
