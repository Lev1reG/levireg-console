import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { DayPanel } from '#/components/budget/day-panel'
import { DeleteTransactionDialog } from '#/components/budget/delete-transaction-dialog'
import { MonthCalendar } from '#/components/budget/month-calendar'
import { MonthPicker } from '#/components/budget/month-picker'
import { SummaryTotals } from '#/components/budget/summary'
import { TransactionDialog } from '#/components/budget/transaction-dialog'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import {
  monthLabel,
  selectedDay,
  selectedMonth,
  summaryQuery,
  summarySearch,
  todayJakarta,
} from '#/lib/budget'
import type { Transaction } from '#/lib/budget'

export const Route = createFileRoute('/_authed/budget/summary')({
  staticData: { crumb: 'Monthly Summary' },
  validateSearch: (search) => summarySearch(search),
  // Day changes must not reload the month.
  loaderDeps: ({ search }) => ({ month: search.month }),
  loader: ({ context, deps }) =>
    context.queryClient.query({
      ...summaryQuery(selectedMonth(deps.month)),
      staleTime: 'static',
    }),
  pendingMs: 150,
  pendingComponent: SummaryPageSkeleton,
  component: MonthlySummary,
})

function SummaryPageSkeleton() {
  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Monthly Summary</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-96 w-full" />
    </main>
  )
}

function MonthlySummary() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/budget/summary' })
  const month = selectedMonth(search.month)
  const day = selectedDay(month, search.day)
  const { data } = useSuspenseQuery(summaryQuery(month))
  // `true` = add dialog, a Transaction = edit dialog.
  const [editing, setEditing] = useState<Transaction | boolean>(false)
  const [deleting, setDeleting] = useState<Transaction | null>(null)

  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          Monthly Summary
        </h1>
        <Button className="h-11 md:h-8" onClick={() => setEditing(true)}>
          <Plus data-icon="inline-start" />
          Add transaction
        </Button>
      </div>
      <MonthPicker
        month={month}
        onChange={(m) => void navigate({ search: { month: m } })}
      />
      <SummaryTotals data={data} />
      {data.daily.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No transactions in {monthLabel(month)}
        </p>
      )}
      <div className="flex flex-col gap-6">
        <MonthCalendar
          month={month}
          daily={data.daily}
          selected={day}
          onSelect={(d) =>
            void navigate({ search: { month: search.month, day: d } })
          }
        />
        {day ? (
          <DayPanel
            day={day}
            onAdd={() => setEditing(true)}
            onEdit={setEditing}
            onDelete={setDeleting}
            // Without a `day` param the current month reselects today.
            onClose={
              search.day
                ? () => void navigate({ search: { month: search.month } })
                : undefined
            }
          />
        ) : (
          <p className="hidden rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground md:block">
            Pick a day to see its transactions.
          </p>
        )}
      </div>
      <TransactionDialog
        // Remount per target so the form starts from its defaults.
        key={typeof editing === 'object' ? editing.id : `add-${day}`}
        open={editing !== false}
        transaction={typeof editing === 'object' ? editing : undefined}
        month={month}
        defaultDate={day ?? todayJakarta()}
        onOpenChange={(o) => !o && setEditing(false)}
      />
      <DeleteTransactionDialog
        transaction={deleting}
        onClose={() => setDeleting(null)}
      />
    </main>
  )
}
