import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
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
import { api, apiCode } from '#/lib/api'
import { BUDGET_KEY } from '#/lib/budget'
import type { Category, Direction } from '#/lib/budget'
import { errorMessage } from '#/lib/error-message'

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
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: BUDGET_KEY })

  const save = useMutation({
    mutationFn: (body: { name: string; direction: Direction }) =>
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
  })

  const form = useForm({
    defaultValues: {
      name: category?.name ?? '',
      direction: category?.direction ?? 'expense',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value, formApi }) => {
      const body = { name: value.name.trim(), direction: value.direction }
      const fieldError = (name: 'name' | 'direction', message: string) =>
        formApi.setErrorMap({
          onSubmit: { form: undefined, fields: { [name]: { message } } },
        })
      onBusyChange(true)
      try {
        await save.mutateAsync(body)
        toast.success(category ? 'Category updated' : 'Category added')
        void refresh()
        onDone()
      } catch (e) {
        const code = apiCode(e)
        if (code === 'category_name_taken')
          fieldError('name', 'A category with this name already exists.')
        else if (code === 'category_in_use')
          fieldError(
            'direction',
            "Direction can't change: this category has transactions.",
          )
        else if (code === 'category_not_found') {
          toast.info('This category no longer exists. The list was refreshed.')
          void refresh()
          onDone()
        } else if (code !== 'unauthorized' && code !== 'forbidden')
          toast.error(errorMessage(e), {
            duration: Infinity,
            action: {
              label: 'Try again',
              onClick: () => void form.handleSubmit(),
            },
          })
      } finally {
        onBusyChange(false)
      }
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
