import { useRef, useState } from 'react'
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
import { BUDGET_KEY } from '#/lib/budget'
import type { Category } from '#/lib/budget'
import { errorMessage } from '#/lib/error-message'

export function DeleteCategoryDialog({
  category,
  onClose,
}: {
  category: Category | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string>()
  // Keep the last category so the text doesn't blank during the close animation.
  const shown = useRef(category)
  if (category) shown.current = category
  const c = shown.current
  const cancelRef = useRef<HTMLButtonElement>(null)

  const del = useMutation({
    mutationFn: (id: string) =>
      api('delete', '/api/v1/budget/categories/{id}', { path: { id } }),
  })

  const close = () => {
    setError(undefined)
    onClose()
  }
  const refresh = () => queryClient.invalidateQueries({ queryKey: BUDGET_KEY })

  const confirm = async () => {
    if (!category) return
    setError(undefined)
    try {
      await del.mutateAsync(category.id)
      toast.success('Category deleted')
      void refresh()
      close()
    } catch (e) {
      const code = apiCode(e)
      if (code === 'category_in_use')
        setError("This category has transactions, so it can't be deleted.")
      else if (code === 'category_not_found') {
        toast.info('This category no longer exists. The list was refreshed.')
        void refresh()
        close()
      } else if (code !== 'unauthorized' && code !== 'forbidden')
        toast.error(errorMessage(e), {
          duration: Infinity,
          action: { label: 'Try again', onClick: () => void confirm() },
        })
    }
  }

  return (
    <AlertDialog
      open={category !== null}
      onOpenChange={(open) => !open && !del.isPending && close()}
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
