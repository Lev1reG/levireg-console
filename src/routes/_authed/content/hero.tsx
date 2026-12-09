import { createFileRoute } from '@tanstack/react-router'
import { PublishCard } from '#/components/content/publish-card'
import { requireSuperadmin } from '#/lib/auth'

export const Route = createFileRoute('/_authed/content/hero')({
  staticData: { crumb: 'Hero' },
  beforeLoad: ({ context }) => requireSuperadmin(context.queryClient),
  component: Hero,
})

function Hero() {
  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Hero</h1>
      <PublishCard />
      <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        Hero editing is coming soon.
      </div>
    </main>
  )
}
