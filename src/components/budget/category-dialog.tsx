import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import { BUDGET_KEY } from '#/lib/budget'
import type { Category, Direction } from '#/lib/budget'

const MAX = 50
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(MAX, `Name must be at most ${MAX} characters.`),
  direction: z.enum(['income', 'expense']),
})

// `category` set = edit, unset = add.
export function CategoryDialog({
  open,
  category,
  onOpenChange,
}: {
  open: boolean
  category?: Category
  onOpenChange: (open: boolean) => void
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-[420px]" showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>
            {category ? 'Edit Category' : 'Add Category'}
          </DialogTitle>
          <DialogDescription>
            Names are unique per direction, ignoring letter case.
          </DialogDescription>
        </DialogHeader>
        <CategoryForm
          category={category}
          onDone={() => onOpenChange(false)}
          onBusyChange={setBusy}
        />
      </DialogContent>
    </Dialog>
  )
}

function CategoryForm({
  category,
  onDone,
  onBusyChange,
}: {
  category?: Category
  onDone: () => void
  onBusyChange: (busy: boolean) => void
}) {
  const { run } = useWrite(
    (body: { name: string; direction: Direction }) =>
      category
        ? api('patch', '/api/v1/budget/categories/{id}', {
            path: { id: category.id },
            // Omit an unchanged Direction so a rename never trips category_in_use.
            body: {
              name: body.name,
              direction:
                body.direction === category.direction
                  ? undefined
                  : body.direction,
            },
          })
        : api('post', '/api/v1/budget/categories', { body }),
    {
      success: () => (category ? 'Category updated' : 'Category added'),
      refresh: BUDGET_KEY,
      onDone,
      onFieldErrors: (errors) =>
        form.setErrorMap({
          onSubmit: {
            form: undefined,
            fields: Object.fromEntries(
              Object.entries(errors).map(([k, message]) => [k, { message }]),
            ),
          },
        }),
      codes: {
        category_name_taken: {
          kind: 'field',
          field: 'name',
          message: 'A category with this name already exists.',
        },
        category_in_use: {
          kind: 'field',
          field: 'direction',
          message: "Direction can't change: this category has transactions.",
        },
        category_not_found: {
          kind: 'gone',
          message: 'This category no longer exists. The list was refreshed.',
        },
      },
      retry: () => void form.handleSubmit(),
    },
    onBusyChange,
  )

  const form = useForm({
    defaultValues: {
      name: category?.name ?? '',
      direction: category?.direction ?? 'expense',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      await run({ name: value.name.trim(), direction: value.direction })
    },
  })

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="cat-name">Name</FieldLabel>
                <Input
                  id="cat-name"
                  autoComplete="off"
                  placeholder="Groceries"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : null}
                <FieldDescription className="text-right tabular-nums">
                  {field.state.value.trim().length}/{MAX}
                </FieldDescription>
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="direction">
          {(field) => {
            const invalid = !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel id="cat-direction-label">Direction</FieldLabel>
                <ToggleGroup
                  variant="outline"
                  aria-labelledby="cat-direction-label"
                  value={[field.state.value]}
                  onValueChange={(v) =>
                    v[0] && field.handleChange(v[0] as Direction)
                  }
                >
                  <ToggleGroupItem value="income">Income</ToggleGroupItem>
                  <ToggleGroupItem value="expense">Expense</ToggleGroupItem>
                </ToggleGroup>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={onDone}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : category ? 'Save' : 'Add'}
              </Button>
            </DialogFooter>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
