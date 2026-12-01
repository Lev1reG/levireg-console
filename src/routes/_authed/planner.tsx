import { useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { AllocationRow, allocColor } from '#/components/planner/allocation-row'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '#/components/ui/input-group'
import { Label } from '#/components/ui/label'
import { meQuery } from '#/lib/auth'
import { formatRupiah, grouped, sharePct } from '#/lib/budget'
import { parseAmount, plan } from '#/lib/planner'
import { usePlannerStore } from '#/stores/planner'

export const Route = createFileRoute('/_authed/planner')({
  staticData: { crumb: 'Salary Planner' },
  component: SalaryPlanner,
})

type Pending = 'template' | 'clear'

const CONFIRM: Record<
  Pending,
  { title: string; body: string; action: string }
> = {
  template: {
    title: 'Replace your allocations?',
    body: 'Your current allocations will be replaced by Needs 50%, Wants 30% and Savings 20%.',
    action: 'Replace',
  },
  clear: {
    title: 'Clear all amounts?',
    body: 'Every amount and percent will be emptied. Names are kept.',
    action: 'Clear',
  },
}

function SalaryPlanner() {
  const { username } = useSuspenseQuery(meQuery).data
  // The store is thin and the page reads all of it, so one subscription.
  const actions = usePlannerStore(username, (x) => x)
  const { salary: salaryRaw, allocations } = actions
  const [pending, setPending] = useState<Pending | null>(null)
  // Keep the last kind so the text doesn't change during the close animation.
  const shown = useRef<Pending>('clear')
  if (pending) shown.current = pending

  const salary = parseAmount(salaryRaw)
  const p = plan(salary, allocations)
  const empty = allocations.length === 0

  const run = (kind: Pending) =>
    kind === 'template' ? actions.applyTemplate() : actions.clearAmounts()
  const ask = (kind: Pending) => (empty ? run(kind) : setPending(kind))

  return (
    <main className="flex max-w-6xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Salary Planner</h1>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-2">
              <Label htmlFor="salary">Salary received</Label>
              <InputGroup className="h-11 md:h-9">
                <InputGroupAddon>
                  <InputGroupText>Rp</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="salary"
                  inputMode="numeric"
                  placeholder="0"
                  value={salaryRaw && grouped(salary)}
                  onChange={(e) => actions.setSalary(e.target.value)}
                />
              </InputGroup>
              {salary === 0 && (
                <p className="text-sm text-muted-foreground">
                  Enter your salary to see percents and what is remaining.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>Allocations</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => ask('template')}>
                  50 / 30 / 20 template
                </Button>
                <Button variant="outline" onClick={() => ask('clear')}>
                  Clear amounts
                </Button>
                <Button onClick={actions.add}>
                  <Plus data-icon="inline-start" />
                  Add allocation
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {empty ? (
                <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">
                    No allocations yet
                  </p>
                  <p>
                    Add an allocation or start from the 50 / 30 / 20 template.
                  </p>
                </div>
              ) : (
                allocations.map((a, i) => (
                  <AllocationRow
                    key={a.id}
                    index={i}
                    allocation={a}
                    amount={p.rows[i].amount}
                    pct={p.rows[i].pct}
                    canFill={salary > 0 && p.remaining > 0}
                    onName={(v) => actions.rename(a.id, v)}
                    onAmount={(v) => actions.setAmount(a.id, v)}
                    onPct={(v) => actions.setPct(a.id, v)}
                    onFill={() => actions.fillRest(a.id)}
                    onRemove={() => {
                      actions.remove(a.id)
                      toast.success('Allocation removed')
                    }}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-4">
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-1">
              <div>
                <p className="text-muted-foreground">Total allocated</p>
                <p className="text-lg font-semibold">
                  {formatRupiah(p.total)}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    {sharePct(p.total, salary)}%
                  </span>
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">
                  {p.over ? 'Over-allocated by' : 'Remaining'}
                </p>
                <p
                  className={`text-lg font-semibold ${p.over ? 'text-destructive' : ''}`}
                >
                  {formatRupiah(Math.abs(p.remaining))}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    {sharePct(Math.abs(p.remaining), salary)}%
                  </span>
                </p>
              </div>
            </div>
            <div
              className="flex h-3 overflow-hidden rounded-full bg-muted"
              role="img"
              aria-label="Allocation split"
            >
              {p.scale > 0 &&
                p.rows.map((r, i) => (
                  <div
                    key={r.id}
                    style={{
                      width: `${(r.amount / p.scale) * 100}%`,
                      backgroundColor: allocColor(i),
                    }}
                  />
                ))}
            </div>
            {!empty && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {allocations.map((a, i) => (
                  <li key={a.id} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: allocColor(i) }}
                    />
                    {a.name || 'Untitled'}
                    <span aria-hidden className="text-muted-foreground/50">
                      |
                    </span>
                    <span className="font-medium">
                      {formatRupiah(p.rows[i].amount)}
                    </span>
                    <span aria-hidden className="text-muted-foreground/50">
                      |
                    </span>
                    <span className="text-muted-foreground">
                      {sharePct(p.rows[i].amount, salary)}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{CONFIRM[shown.current].title}</AlertDialogTitle>
            <AlertDialogDescription>
              {CONFIRM[shown.current].body}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => pending && run(pending)}
            >
              {CONFIRM[shown.current].action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
