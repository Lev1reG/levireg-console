import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import { formatRupiah, summaryQuery } from '#/lib/budget'
import type { MonthlySummary } from '#/lib/budget'
import { cn } from '#/lib/utils'
import { Amount } from './amount'

type Lines = MonthlySummary['income']

const count = (lines: Lines) =>
  lines.length === 0
    ? 'No transactions'
    : `${lines.length} ${lines.length === 1 ? 'category' : 'categories'}`

function StatCard({
  title,
  hint,
  children,
}: {
  title: string
  hint: string
  children: React.ReactNode
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <div className="text-2xl font-semibold tracking-tight">{children}</div>
        <div className="text-xs text-muted-foreground">{hint}</div>
      </CardContent>
    </Card>
  )
}

function Breakdown({
  title,
  empty,
  lines,
  total,
  barClass,
}: {
  title: string
  empty: string
  lines: Lines
  total: number
  barClass: string
}) {
  const [all, setAll] = useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {lines.map((l, i) => {
              const share = Math.round((l.total / total) * 100)
              return (
                <li
                  key={l.category.id}
                  // Mobile shows the top 3 until expanded; desktop shows all.
                  className={cn(i >= 3 && !all && 'max-md:hidden')}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">
                      {l.category.name}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatRupiah(l.total)}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {share}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn('h-full rounded-full', barClass)}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {lines.length > 3 && (
          <Button
            variant="ghost"
            className="h-11 md:hidden"
            onClick={() => setAll((v) => !v)}
          >
            {all ? 'Show less' : 'Show all'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export function SummarySkeleton() {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </>
  )
}

export function SummaryTotals({ data }: { data: MonthlySummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard title="Income" hint={count(data.income)}>
        {formatRupiah(data.total_income)}
      </StatCard>
      <StatCard title="Expenses" hint={count(data.expense)}>
        {formatRupiah(data.total_expense)}
      </StatCard>
      <StatCard title="Net" hint="Income minus expenses">
        <Amount value={data.net} />
      </StatCard>
    </div>
  )
}

export function Summary({ month }: { month: string }) {
  const { data, isError, refetch } = useQuery(summaryQuery(month))
  if (isError && !data) {
    return (
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        Couldn't load the summary.
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    )
  }
  if (!data) return <SummarySkeleton />

  return (
    <>
      <SummaryTotals data={data} />
      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown
          title="Income by category"
          empty="No income recorded this month."
          lines={data.income}
          total={data.total_income}
          barClass="bg-emerald-500"
        />
        <Breakdown
          title="Expenses by category"
          empty="No expenses recorded this month."
          lines={data.expense}
          total={data.total_expense}
          barClass="bg-red-500"
        />
      </div>
    </>
  )
}
