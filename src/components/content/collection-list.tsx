import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  GripVertical,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { DragEndEvent } from '@dnd-kit/core'
import { Badge } from '#/components/ui/badge'
import { Button, buttonVariants } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import type { Row } from '#/lib/content'

type Handlers = {
  onEdit: (id: string) => void
  onDelete: (id: string) => void
  onMove: (id: string, to: number) => void
  disabled: boolean
}

export function CollectionList({
  rows,
  onEdit,
  onDelete,
  onMove,
  disabled,
}: { rows: Row[] } & Handlers) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-10 text-center">
        <p className="font-medium">Nothing here yet</p>
        <p className="text-sm text-muted-foreground">
          Items added to this collection will show up here.
        </p>
      </div>
    )
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    onMove(
      String(active.id),
      rows.findIndex((r) => r.id === over.id),
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={rows} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <SortableRow
              key={r.id}
              row={r}
              index={i}
              last={rows.length - 1}
              {...{ onEdit, onDelete, onMove, disabled }}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

function SortableRow({
  row: r,
  index,
  last,
  onEdit,
  onDelete,
  onMove,
  disabled,
}: { row: Row; index: number; last: number } & Handlers) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: r.id, disabled })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? 'relative z-10 opacity-80' : undefined}
    >
      <Card size="sm">
        <CardContent className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              ref={setActivatorNodeRef}
              variant="ghost"
              size="icon-sm"
              className="shrink-0 cursor-grab touch-none"
              aria-label={`Drag to reorder ${r.title}`}
              disabled={disabled}
              {...attributes}
              {...listeners}
            >
              <GripVertical />
            </Button>
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="truncate font-medium">{r.title}</div>
              {r.subtitle && (
                <div className="line-clamp-2 text-sm text-muted-foreground">
                  {r.subtitle}
                </div>
              )}
              {r.meta && (
                <div className="text-xs text-muted-foreground">{r.meta}</div>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {r.chip && <Badge variant="secondary">{r.chip}</Badge>}
            {r.link && (
              <a
                href={r.link}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Open link
                <ExternalLink data-icon="inline-end" />
              </a>
            )}
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Move ${r.title} up`}
              disabled={disabled || index === 0}
              onClick={() => onMove(r.id, index - 1)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Move ${r.title} down`}
              disabled={disabled || index === last}
              onClick={() => onMove(r.id, index + 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Edit ${r.title}`}
              onClick={() => onEdit(r.id)}
            >
              <Pencil />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Delete ${r.title}`}
              onClick={() => onDelete(r.id)}
            >
              <Trash2 />
            </Button>
          </div>
        </CardContent>
      </Card>
    </li>
  )
}

export function CollectionListSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i}>
          <Skeleton className="h-20 rounded-xl" />
        </li>
      ))}
    </ul>
  )
}
