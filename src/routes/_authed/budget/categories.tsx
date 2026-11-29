import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { CategoryDialog } from '#/components/budget/category-dialog'
import { DeleteCategoryDialog } from '#/components/budget/delete-category-dialog'
import { formatDate } from '#/components/users/format'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import { categoriesQuery } from '#/lib/budget'
import type { Category, Direction } from '#/lib/budget'

export const Route = createFileRoute('/_authed/budget/categories')({
  staticData: { crumb: 'Categories' },
  loader: ({ context }) =>
    context.queryClient.query({ ...categoriesQuery, staleTime: 'static' }),
  pendingMs: 150,
  pendingComponent: CategoriesSkeleton,
  component: Categories,
})

const SECTIONS: { direction: Direction; title: string }[] = [
  { direction: 'income', title: 'Income' },
  { direction: 'expense', title: 'Expense' },
]

function AddButton({
  className,
  onClick,
}: {
  className?: string
  onClick?: () => void
}) {
  return (
    <Button className={className} onClick={onClick}>
      <Plus data-icon="inline-start" />
      Add Category
    </Button>
  )
}

function CategoriesSkeleton() {
  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    </main>
  )
}

type Editing = { category?: Category } | null

function Categories() {
  const { data } = useSuspenseQuery(categoriesQuery)
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const add = () => setEditing({})

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <AddButton className="hidden md:inline-flex" onClick={add} />
      </div>
      <AddButton className="h-11 w-full md:hidden" onClick={add} />
      <div className="grid items-start gap-4 md:grid-cols-2">
        {SECTIONS.map(({ direction, title }) => {
          const items = data.filter((c) => c.direction === direction)
          return (
            <Card key={direction}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {title}
                  <span className="text-xs font-normal tabular-nums text-muted-foreground">
                    {items.length}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No {direction} categories yet.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y">
                    {items.map((c) => (
                      <li
                        key={c.id}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{c.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(c.created_at)}
                          </div>
                        </div>
                        <div className="flex shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${c.name}`}
                            onClick={() => setEditing({ category: c })}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${c.name}`}
                            onClick={() => setDeleting(c)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
      <CategoryDialog
        key={editing?.category?.id ?? 'new'}
        open={editing !== null}
        category={editing?.category}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <DeleteCategoryDialog
        category={deleting}
        onClose={() => setDeleting(null)}
      />
    </main>
  )
}
