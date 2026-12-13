import { ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import type { Row } from '#/lib/content'

export function CollectionList({
  rows,
  onEdit,
  onDelete,
}: {
  rows: Row[]
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-10 text-center">
        <p className="font-medium">Nothing here yet</p>
        <p className="text-sm text-muted-foreground">
          Items added to this collection will show up here.
        </p>
      </div>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id}>
          <Card size="sm">
            <CardContent className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="truncate font-medium">{r.title}</div>
                {r.subtitle && (
                  <div className="line-clamp-2 text-sm text-muted-foreground">
                    {r.subtitle}
                  </div>
                )}
                {r.meta && (
                  <div className="text-xs text-muted-foreground">{r.meta}</div>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {r.chip && <Badge variant="secondary">{r.chip}</Badge>}
                {r.link && (
                  <a
                    href={r.link}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'sm',
                    })}
                  >
                    Open link
                    <ExternalLink data-icon="inline-end" />
                  </a>
                )}
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Edit ${r.title}`}
                  onClick={() => onEdit(r.id)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={`Delete ${r.title}`}
                  onClick={() => onDelete(r.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

export function CollectionListSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i}>
          <Skeleton className="h-20 rounded-xl" />
        </li>
      ))}
    </ul>
  )
}
