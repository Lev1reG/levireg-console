import { Link } from '@tanstack/react-router'
import { useQueries, useQuery } from '@tanstack/react-query'
import { buttonVariants } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import {
  COLLECTIONS,
  COLLECTION_SLUGS,
  collectionQuery,
  publishStatusQuery,
  publishSummary,
} from '#/lib/content'
import { cn } from '#/lib/utils'

// Superadmin-only (the Dashboard gates it). No Publish button here.
export function ContentCard() {
  const { data: status } = useQuery(publishStatusQuery)
  const counts = useQueries({
    queries: COLLECTION_SLUGS.map((slug) => collectionQuery(slug)),
  })
  const s = status && publishSummary(status)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Content</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <div className="font-medium">
            {s?.headline ?? 'Status unavailable'}
          </div>
          {s && (
            <p className="text-xs text-muted-foreground">
              {s.changed} · {s.published}
            </p>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {COLLECTION_SLUGS.map((slug, i) => (
            <div key={slug} className="flex justify-between gap-2">
              <dt className="text-muted-foreground">
                {COLLECTIONS[slug].label}
              </dt>
              <dd className="tabular-nums">{counts[i].data?.length ?? '–'}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter>
        <Link
          to="/content/hero"
          className={cn(buttonVariants({ variant: 'outline' }), 'h-11 md:h-8')}
        >
          Open Content
        </Link>
      </CardFooter>
    </Card>
  )
}
