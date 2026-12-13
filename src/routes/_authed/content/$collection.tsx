import { useState } from 'react'
import { Plus } from 'lucide-react'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { noop, useQuery } from '@tanstack/react-query'
import { PublishCard } from '#/components/content/publish-card'
import {
  CollectionList,
  CollectionListSkeleton,
} from '#/components/content/collection-list'
import { DeleteItemDialog } from '#/components/content/delete-item-dialog'
import { ItemSheet } from '#/components/content/item-sheet'
import { Button } from '#/components/ui/button'
import { requireSuperadmin } from '#/lib/auth'
import type { Item } from '#/lib/content'
import { COLLECTIONS, collectionQuery, isCollectionSlug } from '#/lib/content'

export const Route = createFileRoute('/_authed/content/$collection')({
  staticData: { crumb: 'Content' },
  beforeLoad: async ({ context, params }) => {
    await requireSuperadmin(context.queryClient)
    if (!isCollectionSlug(params.collection)) throw notFound()
  },
  loader: ({ context, params }) => {
    // Fire-and-forget: the page owns its skeleton and error state.
    if (isCollectionSlug(params.collection))
      void context.queryClient
        .query(collectionQuery(params.collection))
        .catch(noop)
  },
  component: Collection,
})

function Collection() {
  const { collection } = Route.useParams()
  // beforeLoad guarantees a known slug
  const slug = collection as keyof typeof COLLECTIONS
  const { data, isError, refetch } = useQuery(collectionQuery(slug))
  // The sheet edits a snapshot, so a refetch can't turn Edit into Add.
  const [sheet, setSheet] = useState<{ slug: string; item?: Item }>()
  const [deleting, setDeleting] = useState<string | null>(null)
  const rows = data?.map(COLLECTIONS[slug].row)

  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {COLLECTIONS[slug].label}
        </h1>
        {data && (
          <span className="text-sm tabular-nums text-muted-foreground">
            {data.length}
          </span>
        )}
        <Button
          className="ml-auto"
          size="sm"
          onClick={() => setSheet({ slug })}
        >
          <Plus data-icon="inline-start" />
          Add
        </Button>
      </div>
      <PublishCard />
      {rows ? (
        <CollectionList
          rows={rows}
          onEdit={(id) =>
            setSheet({ slug, item: data?.find((i) => i.id === id) })
          }
          onDelete={setDeleting}
        />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">Couldn't load this content</p>
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <CollectionListSkeleton />
      )}
      {sheet?.slug === slug && (
        <ItemSheet
          key={sheet.item?.id ?? 'new'}
          slug={slug}
          item={sheet.item}
          onClose={() => setSheet(undefined)}
        />
      )}
      <DeleteItemDialog
        slug={slug}
        row={rows?.find((r) => r.id === deleting) ?? null}
        onClose={() => setDeleting(null)}
      />
    </main>
  )
}
