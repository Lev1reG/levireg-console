import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Rocket } from 'lucide-react'
import { toast } from 'sonner'
import { FormDialog } from '#/components/form-dialog'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import { api, apiCode } from '#/lib/api'
import { publishStatusQuery, publishSummary } from '#/lib/content'
import { errorMessage } from '#/lib/error-message'
import { cn } from '#/lib/utils'

function PublishDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const publish = useMutation({
    mutationFn: () => api('post', '/api/v1/content/publish'),
    onSuccess: () => {
      toast.success('Published. The site is rebuilding.')
      onOpenChange(false)
      return queryClient.invalidateQueries({
        queryKey: publishStatusQuery.queryKey,
      })
    },
  })

  return (
    <FormDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) publish.reset()
        onOpenChange(next)
      }}
      title="Publish content?"
      description="The website will rebuild with the content as it is now."
    >
      {({ onDone, onBusyChange }) => (
        <>
          {publish.isError && (
            <p role="alert" className="text-sm text-destructive">
              {apiCode(publish.error) === 'publish_failed'
                ? "The site didn't rebuild. Nothing was published."
                : errorMessage(publish.error)}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={publish.isPending}
              onClick={onDone}
            >
              Cancel
            </Button>
            <Button
              disabled={publish.isPending}
              onClick={() => {
                onBusyChange(true)
                publish.mutate(undefined, {
                  onSettled: () => onBusyChange(false),
                })
              }}
            >
              {publish.isError ? 'Try again' : 'Publish'}
            </Button>
          </div>
        </>
      )}
    </FormDialog>
  )
}

// Superadmin-only; its routes guard that. Publish stays usable when the
// status fails to load.
export function PublishCard() {
  const { data, isError, refetch } = useQuery(publishStatusQuery)
  const [open, setOpen] = useState(false)
  const s = data && publishSummary(data)

  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-0.5">
          {s ? (
            <>
              <div className="flex items-center gap-2 font-medium">
                <span
                  aria-hidden
                  className={cn(
                    'size-2 rounded-full',
                    s.unpublished ? 'bg-amber-500' : 'bg-emerald-500',
                  )}
                />
                {s.headline}
              </div>
              <p className="text-xs text-muted-foreground">
                {s.changed} · {s.published}
              </p>
            </>
          ) : isError ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">Status unavailable</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-64" />
            </>
          )}
        </div>
        <Button className="h-11 md:h-8" onClick={() => setOpen(true)}>
          <Rocket data-icon="inline-start" />
          Publish
        </Button>
      </CardContent>
      <PublishDialog open={open} onOpenChange={setOpen} />
    </Card>
  )
}
