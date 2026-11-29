import { cn } from '#/lib/utils'
import { formatSignedRupiah } from '#/lib/budget'

export const toneClass = (n: number) =>
  n > 0
    ? 'text-emerald-600 dark:text-emerald-400'
    : n < 0
      ? 'text-red-600 dark:text-red-400'
      : ''

// Signed rupiah, green when positive, red when negative.
export function Amount({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  return (
    <span className={cn('tabular-nums', toneClass(value), className)}>
      {formatSignedRupiah(value)}
    </span>
  )
}
