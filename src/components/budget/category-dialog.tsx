import { z } from 'zod'
import { FormDialog } from '#/components/form-dialog'
import { setFieldErrors, useAppForm } from '#/components/form'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import { BUDGET_KEY } from '#/lib/budget'
import type { Category, Direction } from '#/lib/budget'

const MAX = 50
const DIRECTIONS = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
]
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
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={category ? 'Edit Category' : 'Add Category'}
      description="Names are unique per direction, ignoring letter case."
    >
      {(props) => <CategoryForm category={category} {...props} />}
    </FormDialog>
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
      onFieldErrors: (errors) => setFieldErrors(form, errors),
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

  const form = useAppForm({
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
    <form.AppForm>
      <form.Form>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name" placeholder="Groceries" max={MAX} />
          )}
        </form.AppField>
        <form.AppField name="direction">
          {(field) => (
            <field.ToggleField label="Direction" options={DIRECTIONS} />
          )}
        </form.AppField>
        <form.SubmitFooter
          label={category ? 'Save' : 'Add'}
          pendingLabel="Saving…"
          onCancel={onDone}
        />
      </form.Form>
    </form.AppForm>
  )
}
