import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { DAY_LIMIT, dayQuery, formatTxDate } from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { PAGING_DEFAULTS } from '#/lib/paging'
import { TransactionsCards } from './transactions'

// "Transactions on <date>": one day's Transactions with add, edit and delete.
// `onClose` is omitted when closing would be a no-op.
export function DayPanel({
  day,
  onAdd,
  onEdit,
  onDelete,
  onClose,
}: {
  day: string
  onAdd: () => void
  onEdit: (t: Transaction) => void
  onDelete: (t: Transaction) => void
  onClose?: () => void
}) {
  const { data, isError, refetch } = useQuery(dayQuery(day))

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">
          Transactions on {formatTxDate(day)}
        </h2>
        <div className="flex items-center gap-1">
          <Button className="h-11 md:h-8" variant="outline" onClick={onAdd}>
            <Plus data-icon="inline-start" />
            Add transaction
          </Button>
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              className="size-11 md:size-8"
              aria-label="Close"
              onClick={onClose}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      {isError && !data ? (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          Couldn't load this day.
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : !data ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : data.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No transactions on this day.
        </p>
      ) : (
        <>
          <TransactionsCards
            items={data.data}
            showDate={false}
            onEdit={onEdit}
            onDelete={onDelete}
          />
          {data.meta.total > DAY_LIMIT && (
            <p className="text-sm text-muted-foreground">
              Showing {DAY_LIMIT} of {data.meta.total} transactions.{' '}
              <Link
                to="/budget"
                search={{ ...PAGING_DEFAULTS, month: day.slice(0, 7) }}
                className="underline underline-offset-4"
              >
                See all in Budget
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  )
}
