import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/budget/')({
  staticData: { crumb: 'Budget' },
  component: () => (
    <main className="flex max-w-6xl flex-col gap-1.5 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Budget</h1>
      <p className="text-sm text-muted-foreground">Coming soon.</p>
    </main>
  ),
})
