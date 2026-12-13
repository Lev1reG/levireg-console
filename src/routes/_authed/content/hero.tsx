import { createFileRoute } from '@tanstack/react-router'
import { noop, useQuery } from '@tanstack/react-query'
import { HeroForm } from '#/components/content/hero-form'
import { PublishCard } from '#/components/content/publish-card'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { requireSuperadmin } from '#/lib/auth'
import { heroQuery } from '#/lib/content'

export const Route = createFileRoute('/_authed/content/hero')({
  staticData: { crumb: 'Hero' },
  beforeLoad: ({ context }) => requireSuperadmin(context.queryClient),
  loader: ({ context }) => {
    // Fire-and-forget: the page owns its skeleton and error state.
    void context.queryClient.query(heroQuery).catch(noop)
  },
  component: Hero,
})

function Hero() {
  const { data, isError, refetch } = useQuery(heroQuery)
  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Hero</h1>
      <PublishCard />
      {data ? (
        <HeroForm hero={data} />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">Couldn't load the Hero</p>
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <Skeleton className="h-80 w-full rounded-2xl" />
      )}
    </main>
  )
}
