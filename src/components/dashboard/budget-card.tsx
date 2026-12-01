import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { Amount } from '#/components/budget/amount'
import { TransactionDialog } from '#/components/budget/transaction-dialog'
import { Button, buttonVariants } from '#/components/ui/button'
import { cn } from 'cn'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import {
  currentMonth,
  formatRupiah,
  sharePct,
  monthLabel,
  summaryQuery,
} from '#/lib/budget'
import { PAGING_DEFAULTS } from '#/lib/paging'

export function BudgetCard() {
  const month = currentMonth()
  const [adding, setAdding] = useState(false)
  const { data, isError, refetch } = useQuery(summaryQuery(month))
  const top = data?.expense.slice(0, 3) ?? []

  return (
    <Card>
      <CardHeader>
        <CardTitle>Budget · {monthLabel(month)}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isError && !data ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            Couldn't load the summary.
            <Button variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : !data ? (
          <Skeleton className="h-40" />
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Income</dt>
                <dd className="font-semibold tabular-nums">
                  {formatRupiah(data.total_income)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Expenses</dt>
                <dd className="font-semibold tabular-nums">
                  {formatRupiah(data.total_expense)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Net</dt>
                <dd className="font-semibold">
                  <Amount value={data.net} />
                </dd>
              </div>
            </dl>
            {top.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No expenses recorded this month.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {top.map((l) => {
                  return (
                    <li key={l.category.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-medium">
                          {l.category.name}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatRupiah(l.total)}
                          <span className="ml-2 text-xs text-muted-foreground">
                            {sharePct(l.total, data.total_expense)}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full min-w-0.5 rounded-full bg-red-500"
                          style={{
                            width: `${(l.total / data.total_expense) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button className="h-11 md:h-8" onClick={() => setAdding(true)}>
          <Plus data-icon="inline-start" />
          Add transaction
        </Button>
        <Link
          to="/budget"
          search={PAGING_DEFAULTS}
          className={cn(buttonVariants({ variant: 'outline' }), 'h-11 md:h-8')}
        >
          View budget
        </Link>
      </CardFooter>
      <TransactionDialog open={adding} month={month} onOpenChange={setAdding} />
    </Card>
  )
}
