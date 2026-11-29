import { useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { Calendar, CalendarDayButton } from '#/components/ui/calendar'
import {
  formatCompactRupiah,
  formatRupiah,
  formatTxDate,
  todayJakarta,
} from '#/lib/budget'
import type { MonthlySummary } from '#/lib/budget'
import { cn } from '#/lib/utils'
import { toneClass } from './amount'

type Daily = MonthlySummary['daily'][number]

const label = (date: string, d: Daily | undefined) =>
  d
    ? `${formatTxDate(date)}: income ${formatRupiah(d.total_income)}, expense ${formatRupiah(d.total_expense)}, net ${formatRupiah(d.net)}`
    : `${formatTxDate(date)}: no transactions`

// The month's days, each carrying its Daily total. The month comes from the
// URL, so the built-in navigation and caption are hidden.
export function MonthCalendar({
  month,
  daily,
  selected,
  onSelect,
}: {
  month: string // YYYY-MM
  daily: Daily[]
  selected: string | undefined // YYYY-MM-DD
  onSelect: (day: string) => void
}) {
  // Stable component identity: a new one per render would remount every cell.
  const components = useMemo(() => {
    const byDate = new Map(daily.map((d) => [d.date, d]))
    return {
      DayButton: ({
        day,
        modifiers,
        children: _,
        ...props
      }: React.ComponentProps<typeof CalendarDayButton>) => {
        const iso = format(day.date, 'yyyy-MM-dd')
        const d = byDate.get(iso)
        const tone = (n: number) => (modifiers.selected ? '' : toneClass(n))
        return (
          <CalendarDayButton
            {...props}
            day={day}
            modifiers={modifiers}
            aria-label={label(iso, d)}
            title={label(iso, d)}
            className="h-full min-h-14 aspect-auto w-full items-start justify-start gap-0.5 p-1 md:min-h-24 md:p-2"
          >
            <span className="text-sm font-medium">{day.date.getDate()}</span>
            {d && (
              <span className="flex w-full flex-col items-start text-[10px] tabular-nums opacity-100! md:text-xs">
                <span className={cn('hidden md:block', tone(1))}>
                  {formatCompactRupiah(d.total_income, true)}
                </span>
                <span className={cn('hidden md:block', tone(-1))}>
                  {formatCompactRupiah(-d.total_expense)}
                </span>
                <span className={tone(d.net)}>
                  <span className="hidden md:inline">= </span>
                  {formatCompactRupiah(d.net, true)}
                </span>
              </span>
            )}
          </CalendarDayButton>
        )
      },
    }
  }, [daily])

  return (
    <Calendar
      mode="single"
      month={parseISO(`${month}-01`)}
      today={parseISO(todayJakarta())}
      selected={selected ? parseISO(selected) : undefined}
      onSelect={(d) => d && onSelect(format(d, 'yyyy-MM-dd'))}
      weekStartsOn={1}
      showOutsideDays={false}
      hideNavigation
      components={components}
      className="w-full p-0"
      classNames={{
        root: 'w-full',
        month_caption: 'hidden',
        day: 'group/day relative flex-1 p-0 text-center select-none',
        weekday:
          'flex-1 py-1 text-center text-[0.8rem] font-normal text-muted-foreground',
      }}
    />
  )
}
