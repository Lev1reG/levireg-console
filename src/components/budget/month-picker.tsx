import { Button } from '#/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  MONTH_NUMBERS,
  currentMonth,
  monthNameOf,
  yearOptions,
} from '#/lib/budget'

const MONTH_ITEMS = MONTH_NUMBERS.map((m) => ({
  value: m,
  label: monthNameOf(m),
}))

export function MonthPicker({
  month,
  onChange,
}: {
  month: string // selected YYYY-MM
  // `undefined` means the current month
  onChange: (month: string | undefined) => void
}) {
  const current = currentMonth()
  const [year, mm] = [month.slice(0, 4), month.slice(5, 7)]
  const years = yearOptions(+year, +current.slice(0, 4))
  const pick = (next: string) => onChange(next === current ? undefined : next)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={mm}
        items={MONTH_ITEMS}
        onValueChange={(v) => v && pick(`${year}-${v}`)}
      >
        <SelectTrigger aria-label="Month" className="h-11 w-36 md:h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTH_ITEMS.map((m) => (
            <SelectItem key={m.value} value={m.value}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={year} onValueChange={(v) => v && pick(`${v}-${mm}`)}>
        <SelectTrigger aria-label="Year" className="h-11 w-24 md:h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((y) => (
            <SelectItem key={y} value={String(y)}>
              {y}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {month !== current && (
        <Button
          variant="outline"
          className="h-11 md:h-8"
          onClick={() => onChange(undefined)}
        >
          This month
        </Button>
      )}
    </div>
  )
}
