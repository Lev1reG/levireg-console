import { Trash2, Wand2 } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '#/components/ui/input-group'
import { grouped } from '#/lib/budget'
import { NAME_MAX, pctLabel } from '#/lib/planner'
import type { Allocation } from '#/lib/planner'

// Palette repeats in order once rows outnumber the six colors.
export const allocColor = (i: number) => `var(--alloc-${(i % 6) + 1})`

export function AllocationRow({
  index,
  allocation: a,
  amount,
  pct,
  canFill,
  onName,
  onAmount,
  onPct,
  onFill,
  onRemove,
}: {
  index: number
  allocation: Allocation
  amount: number
  pct: number
  canFill: boolean
  onName: (v: string) => void
  onAmount: (v: string) => void
  onPct: (v: string) => void
  onFill: () => void
  onRemove: () => void
}) {
  const label = a.name || `allocation ${index + 1}`
  const amountText =
    a.by === 'amount'
      ? a.amount && grouped(Number(a.amount))
      : a.pct && grouped(amount)
  const pctText = a.by === 'pct' ? pctLabel(a.pct) : a.amount && pctLabel(pct)

  return (
    <div className="flex flex-col gap-2 rounded-2xl border p-3 md:flex-row md:items-center">
      <div className="flex items-center gap-2 md:flex-1">
        <span
          aria-hidden
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: allocColor(index) }}
        />
        <Input
          aria-label={`Name of ${label}`}
          placeholder="Name"
          maxLength={NAME_MAX}
          value={a.name}
          onChange={(e) => onName(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        <InputGroup className="md:w-44">
          <InputGroupAddon>
            <InputGroupText>Rp</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            inputMode="numeric"
            aria-label={`Amount of ${label}`}
            placeholder="0"
            value={amountText}
            onChange={(e) => onAmount(e.target.value)}
          />
        </InputGroup>
        <InputGroup className="w-24">
          <InputGroupInput
            inputMode="decimal"
            aria-label={`Percent of ${label}`}
            placeholder="0"
            value={pctText}
            onChange={(e) => onPct(e.target.value)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>%</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <Button
          variant="outline"
          disabled={!canFill}
          onClick={onFill}
          aria-label={`Fill rest into ${label}`}
        >
          <Wand2 data-icon="inline-start" />
          Fill rest
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
        >
          <Trash2 />
        </Button>
      </div>
    </div>
  )
}
