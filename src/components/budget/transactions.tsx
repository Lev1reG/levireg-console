import { Card, CardContent } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { formatTxDate } from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { Amount } from './amount'

const heads = ['Date', 'Category', 'Note', 'Amount']

const signed = (t: Transaction) =>
  t.category.direction === 'income' ? t.amount : -t.amount

function CategoryCell({ t }: { t: Transaction }) {
  return (
    <>
      <div className="truncate font-medium">{t.category.name}</div>
      <div className="text-xs capitalize text-muted-foreground">
        {t.category.direction}
      </div>
    </>
  )
}

export function TransactionsTable({ items }: { items: Transaction[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {heads.map((h) => (
            <TableHead key={h} className={h === 'Amount' ? 'text-right' : ''}>
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((t) => (
          <TableRow key={t.id}>
            <TableCell className="text-muted-foreground">
              {formatTxDate(t.date)}
            </TableCell>
            <TableCell>
              <CategoryCell t={t} />
            </TableCell>
            <TableCell className="max-w-xs truncate text-muted-foreground">
              {t.note ?? '—'}
            </TableCell>
            <TableCell className="text-right">
              <Amount value={signed(t)} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function TransactionsCards({ items }: { items: Transaction[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((t) => (
        <li key={t.id}>
          <Card size="sm">
            <CardContent className="flex flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <CategoryCell t={t} />
                </div>
                <Amount value={signed(t)} className="shrink-0 font-medium" />
              </div>
              <div className="text-xs text-muted-foreground">
                {formatTxDate(t.date)}
              </div>
              <div className="text-sm text-muted-foreground">
                {t.note ?? '—'}
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

export function TransactionsSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  )
}
