import { useEffect, useState } from 'react'
import {
  Link,
  createFileRoute,
  redirect,
  stripSearchParams,
  useNavigate,
} from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { noop, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { DeleteTransactionDialog } from '#/components/budget/delete-transaction-dialog'
import { MonthPicker } from '#/components/budget/month-picker'
import { Summary, SummarySkeleton } from '#/components/budget/summary'
import { TransactionDialog } from '#/components/budget/transaction-dialog'
import {
  TransactionsCards,
  TransactionsSkeleton,
  TransactionsTable,
} from '#/components/budget/transactions'
import { PaginationFooter } from '#/components/pagination-footer'
import { Button } from '#/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  BUDGET_DEFAULT_SEARCH,
  budgetSearchSchema,
  categoriesQuery,
  monthLabel,
  selectedMonth,
  summaryQuery,
  transactionsQuery,
} from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { pastEndPage } from '#/lib/users'

export const Route = createFileRoute('/_authed/budget/')({
  staticData: { crumb: 'Budget' },
  validateSearch: budgetSearchSchema,
  search: { middlewares: [stripSearchParams(BUDGET_DEFAULT_SEARCH)] },
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    const { queryClient } = context
    const month = selectedMonth(deps.month)
    void queryClient.query(summaryQuery(month)).catch(noop)
    void queryClient.query(categoriesQuery).catch(noop)
    const { data, meta } = await queryClient.query({
      ...transactionsQuery(month, deps),
      staleTime: 'static',
    })
    const last = pastEndPage(data.length, meta)
    if (last) {
      throw redirect({
        to: '/budget',
        search: { ...deps, page: last },
        replace: true,
      })
    }
  },
  pendingMs: 150,
  pendingComponent: BudgetSkeleton,
  component: Budget,
})

function BudgetSkeleton() {
  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Budget</h1>
      <SummarySkeleton />
      <TransactionsSkeleton />
    </main>
  )
}

const ALL = 'all'

function CategoryFilter({
  value,
  onChange,
}: {
  value: string | undefined
  onChange: (id: string | undefined) => void
}) {
  const { data: categories = [] } = useQuery(categoriesQuery)
  const groups = (['income', 'expense'] as const).map((direction) => ({
    direction,
    items: categories.filter((c) => c.direction === direction),
  }))
  const items = [
    { value: ALL, label: 'All categories' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ]

  return (
    <Select
      value={value ?? ALL}
      items={items}
      onValueChange={(v) => onChange(v === ALL || !v ? undefined : v)}
    >
      <SelectTrigger
        aria-label="Filter by category"
        className="h-11 w-full md:h-8 md:w-56"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All categories</SelectItem>
        {groups.map(
          (g) =>
            g.items.length > 0 && (
              <SelectGroup key={g.direction}>
                <SelectLabel className="capitalize">{g.direction}</SelectLabel>
                {g.items.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            ),
        )}
      </SelectContent>
    </Select>
  )
}

function Budget() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/budget/' })
  const month = selectedMonth(search.month)
  // `true` = add dialog, a Transaction = edit dialog.
  const [editing, setEditing] = useState<Transaction | boolean>(false)
  const [deleting, setDeleting] = useState<Transaction | null>(null)
  const {
    data: { data: items, meta },
  } = useSuspenseQuery(transactionsQuery(month, search))

  // After a refetch empties the last page, step back.
  const last = pastEndPage(items.length, meta)
  useEffect(() => {
    if (last)
      void navigate({ search: { ...search, page: last }, replace: true })
  }, [last, navigate, search])

  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Budget</h1>
        <Button className="h-11 md:h-8" onClick={() => setEditing(true)}>
          <Plus data-icon="inline-start" />
          Add transaction
        </Button>
        <MonthPicker
          month={month}
          onChange={(m) =>
            void navigate({ search: { ...search, month: m, page: 1 } })
          }
        />
      </div>

      <Summary month={month} />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h2 className="text-lg font-semibold tracking-tight">Transactions</h2>
        <Link
          to="/budget/categories"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Manage categories
        </Link>
      </div>
      <CategoryFilter
        value={search.category}
        onChange={(category) =>
          void navigate({ search: { ...search, category, page: 1 } })
        }
      />

      {meta.total === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
          {search.category ? (
            <>
              <p className="font-medium">No matching transactions</p>
              <p className="text-sm text-muted-foreground">
                Nothing in this category for {monthLabel(month)}.
              </p>
              <Button
                variant="outline"
                onClick={() =>
                  void navigate({
                    search: { ...search, category: undefined, page: 1 },
                  })
                }
              >
                Clear filter
              </Button>
            </>
          ) : (
            <>
              <p className="font-medium">No transactions</p>
              <p className="text-sm text-muted-foreground">
                Nothing recorded for {monthLabel(month)}.
              </p>
              <Button onClick={() => setEditing(true)}>Add transaction</Button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <TransactionsTable
              items={items}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          </div>
          <div className="md:hidden">
            <TransactionsCards
              items={items}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          </div>
          <PaginationFooter
            page={search.page}
            perPage={search.per_page}
            total={meta.total}
            link={(page) => ({ to: '/budget', search: { ...search, page } })}
            onChange={(patch) =>
              void navigate({ search: { ...search, ...patch } })
            }
          />
        </>
      )}
      <TransactionDialog
        // Remount per target so the form starts from its defaults.
        key={typeof editing === 'object' ? editing.id : 'add'}
        open={editing !== false}
        transaction={typeof editing === 'object' ? editing : undefined}
        month={month}
        onOpenChange={(o) => !o && setEditing(false)}
      />
      <DeleteTransactionDialog
        transaction={deleting}
        onClose={() => setDeleting(null)}
      />
    </main>
  )
}
