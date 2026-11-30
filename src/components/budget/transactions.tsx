import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '#/components/ui/button'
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
import { formatTxDate, txLabel } from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { Amount } from './amount'

const heads = ['Date', 'Category', 'Wallet', 'Note', 'Amount']

type Actions = {
  onEdit: (t: Transaction) => void
  onDelete: (t: Transaction) => void
}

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

function RowActions({ t, onEdit, onDelete }: Actions & { t: Transaction }) {
  return (
    <div className="flex justify-end">
      <Button
        variant="ghost"
        size="icon"
        className="size-11 md:size-8"
        aria-label={txLabel('Edit', t)}
        onClick={() => onEdit(t)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 md:size-8"
        aria-label={txLabel('Delete', t)}
        onClick={() => onDelete(t)}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

export function TransactionsTable({
  items,
  ...actions
}: { items: Transaction[] } & Actions) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {heads.map((h) => (
            <TableHead key={h} className={h === 'Amount' ? 'text-right' : ''}>
              {h}
            </TableHead>
          ))}
          <TableHead className="w-24">
            <span className="sr-only">Actions</span>
          </TableHead>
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
            <TableCell className="max-w-40 truncate">{t.wallet.name}</TableCell>
            <TableCell className="max-w-xs truncate text-muted-foreground">
              {t.note ?? '—'}
            </TableCell>
            <TableCell className="text-right">
              <Amount value={signed(t)} />
            </TableCell>
            <TableCell>
              <RowActions t={t} {...actions} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// `showDate` is false in the day panel, where every row shares one date.
export function TransactionsCards({
  items,
  showDate = true,
  ...actions
}: { items: Transaction[]; showDate?: boolean } & Actions) {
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
                {[
                  showDate && formatTxDate(t.date),
                  t.wallet.name,
                  t.note ?? '—',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              <RowActions t={t} {...actions} />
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
