import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Button, buttonVariants } from '#/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import { formatRupiah, totalBalance, walletsQuery } from '#/lib/budget'
import { cn } from '#/lib/utils'

const danger = (n: number) => (n < 0 ? 'text-destructive' : '')

export function WalletsCard() {
  const { data, isError, refetch } = useQuery(walletsQuery)
  const total = data ? totalBalance(data) : 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallets</CardTitle>
        <CardAction>
          <Link
            to="/budget/wallets"
            className={buttonVariants({ variant: 'link', size: 'sm' })}
          >
            Manage
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isError && !data ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            Couldn't load the wallets.
            <Button variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : !data ? (
          <Skeleton className="h-32" />
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No wallets yet.{' '}
            <Link
              to="/budget/wallets"
              className="text-foreground underline underline-offset-4"
            >
              Add a wallet
            </Link>
          </p>
        ) : (
          <>
            <div>
              <div className="text-sm text-muted-foreground">Total balance</div>
              <div
                className={cn(
                  'text-2xl font-semibold tabular-nums',
                  danger(total),
                )}
              >
                {formatRupiah(total)}
              </div>
            </div>
            {/* shortcut: no row cap, add one if the wallet list grows long */}
            <ul className="flex flex-col gap-2 text-sm">
              {data.map((w) => (
                <li
                  key={w.id}
                  className="flex items-baseline justify-between gap-2"
                >
                  <span className="truncate font-medium">{w.name}</span>
                  <span
                    className={cn('shrink-0 tabular-nums', danger(w.balance))}
                  >
                    {formatRupiah(w.balance)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
