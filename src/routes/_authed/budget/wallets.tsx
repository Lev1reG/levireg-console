import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { DeleteWalletDialog } from '#/components/budget/delete-wallet-dialog'
import { WalletDialog } from '#/components/budget/wallet-dialog'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { formatRupiah, totalBalance, walletsQuery } from '#/lib/budget'
import { formatDate } from '#/lib/format'
import { cn } from '#/lib/utils'
import type { Wallet } from '#/lib/budget'

export const Route = createFileRoute('/_authed/budget/wallets')({
  staticData: { crumb: 'Wallets' },
  loader: ({ context }) =>
    context.queryClient.query({ ...walletsQuery, staleTime: 'static' }),
  pendingMs: 150,
  pendingComponent: WalletsSkeleton,
  component: Wallets,
})

const danger = (n: number) => (n < 0 ? 'text-destructive' : '')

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
      Add wallet
    </Button>
  )
}

function WalletsSkeleton() {
  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Wallets</h1>
      <Skeleton className="h-24" />
      <Skeleton className="h-48" />
    </main>
  )
}

type Editing = { wallet?: Wallet } | null

function Wallets() {
  const { data } = useSuspenseQuery(walletsQuery)
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<Wallet | null>(null)
  const add = () => setEditing({})
  const total = totalBalance(data)

  const actions = (w: Wallet, className?: string) => (
    <div className="flex shrink-0">
      <Button
        variant="ghost"
        size="icon"
        className={className}
        aria-label={`Edit ${w.name}`}
        onClick={() => setEditing({ wallet: w })}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={className}
        aria-label={`Delete ${w.name}`}
        onClick={() => setDeleting(w)}
      >
        <Trash2 />
      </Button>
    </div>
  )

  return (
    <main className="flex max-w-4xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Wallets</h1>
        <AddButton className="hidden md:inline-flex" onClick={add} />
      </div>
      <AddButton className="h-11 w-full md:hidden" onClick={add} />

      <Card>
        <CardHeader>
          <CardTitle>Total balance</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={cn('text-2xl font-semibold tabular-nums', danger(total))}
          >
            {formatRupiah(total)}
          </div>
          <div className="text-sm text-muted-foreground">
            {data.length} {data.length === 1 ? 'wallet' : 'wallets'}
          </div>
        </CardContent>
      </Card>

      {data.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8">
            <p className="font-medium">No wallets yet</p>
            <AddButton onClick={add} />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Opening balance</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">{w.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatRupiah(w.opening_balance)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-right tabular-nums',
                        danger(w.balance),
                      )}
                    >
                      {formatRupiah(w.balance)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(w.created_at)}
                    </TableCell>
                    <TableCell>{actions(w)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <ul className="flex flex-col gap-3 md:hidden">
            {data.map((w) => (
              <li key={w.id}>
                <Card>
                  <CardContent className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{w.name}</div>
                      <div
                        className={cn(
                          'text-lg font-semibold tabular-nums',
                          danger(w.balance),
                        )}
                      >
                        {formatRupiah(w.balance)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Opening {formatRupiah(w.opening_balance)} ·{' '}
                        {formatDate(w.created_at)}
                      </div>
                    </div>
                    {actions(w, 'size-11')}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <WalletDialog
        key={editing?.wallet?.id ?? 'new'}
        open={editing !== null}
        wallet={editing?.wallet}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <DeleteWalletDialog wallet={deleting} onClose={() => setDeleting(null)} />
    </main>
  )
}
