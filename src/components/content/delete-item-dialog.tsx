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
import { CONTENT_CODES, CONTENT_KEY } from '#/lib/content'
import type { CollectionSlug, Row } from '#/lib/content'

export function DeleteItemDialog({
  slug,
  row,
  onClose,
}: {
  slug: CollectionSlug
  row: Row | null
  onClose: () => void
}) {
  const [error, setError] = useState<string>()
  // Keep the last row so the text doesn't blank during the close animation.
  const shown = useRef(row)
  if (row) shown.current = row
  const cancelRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    setError(undefined)
    onClose()
  }

  const { run, busy } = useWrite(
    (id: string) =>
      api('delete', '/api/v1/content/{collection}/{id}', {
        path: { collection: slug, id },
      }),
    {
      success: () => 'Item deleted',
      refresh: CONTENT_KEY,
      onDone: close,
      onFieldErrors: (e) => setError(e.form),
      codes: CONTENT_CODES,
    },
  )

  return (
    <AlertDialog
      open={row !== null}
      onOpenChange={(open) => !open && !busy && close()}
    >
      <AlertDialogContent initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{shown.current?.title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This item will be permanently deleted. The website drops it on the
            next Publish.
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
            onClick={() => {
              if (!row) return
              setError(undefined)
              void run(row.id)
            }}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
