import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'

// Dialog that cannot be dismissed while its form is saving. `children` is the
// form; it gets `onDone` (close) and `onBusyChange` (lock while saving).
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  className = 'sm:max-w-[420px]',
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  className?: string
  children: (props: {
    onDone: () => void
    onBusyChange: (busy: boolean) => void
  }) => ReactNode
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
    >
      <DialogContent className={className} showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children({
          onDone: () => onOpenChange(false),
          onBusyChange: setBusy,
        })}
      </DialogContent>
    </Dialog>
  )
}
