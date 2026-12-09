import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { BudgetCard } from '#/components/dashboard/budget-card'
import { WalletsCard } from '#/components/dashboard/wallets-card'
import { ContentCard } from '#/components/dashboard/content-card'
import { PendingUsersCard } from '#/components/dashboard/pending-users-card'
import { meQuery } from '#/lib/auth'

export const Route = createFileRoute('/_authed/')({
  staticData: { crumb: 'Dashboard' },
  component: Home,
})

function Home() {
  const { data: me } = useSuspenseQuery(meQuery)
  return (
    <main className="flex max-w-6xl flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Signed in as {me.name}.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <BudgetCard />
        <div className="flex flex-col gap-4">
          <WalletsCard />
          {me.role === 'superadmin' && (
            <>
              <ContentCard />
              <PendingUsersCard />
            </>
          )}
        </div>
      </div>
    </main>
  )
}
