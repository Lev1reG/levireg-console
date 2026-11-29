import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import { format, parseISO } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '#/components/ui/button'
import { Calendar } from '#/components/ui/calendar'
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import { api, apiCode, apiEnvelope } from '#/lib/api'
import {
  AMOUNT_MAX,
  BUDGET_KEY,
  NOTE_MAX,
  categoriesQuery,
  cleanAmount,
  grouped,
  savedToast,
  todayJakarta,
} from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { errorMessage } from '#/lib/error-message'

const schema = z.object({
  category_id: z.string().min(1, 'Choose a category.'),
  amount: z
    .string()
    .refine(
      (v) => v !== '' && +v >= 1 && +v <= AMOUNT_MAX,
      'Amount must be between 1 and 999,999,999,999.',
    ),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date is required.'),
  note: z
    .string()
    .trim()
    .max(NOTE_MAX, `Note must be at most ${NOTE_MAX} characters.`),
})

const FIELDS = ['category_id', 'amount', 'date', 'note'] as const

// `transaction` set = edit, unset = add. `month` (YYYY-MM) is the month being
// viewed; saving outside it names the saved month in the toast.
export function TransactionDialog({
  open,
  transaction,
  month,
  onOpenChange,
}: {
  open: boolean
  transaction?: Transaction
  month?: string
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
            {transaction ? 'Edit Transaction' : 'Add Transaction'}
          </DialogTitle>
          <DialogDescription>
            The category decides whether this is income or expense.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          transaction={transaction}
          month={month}
          onDone={() => onOpenChange(false)}
          onBusyChange={setBusy}
        />
      </DialogContent>
    </Dialog>
  )
}

function TransactionForm({
  transaction,
  month,
  onDone,
  onBusyChange,
}: {
  transaction?: Transaction
  month?: string
  onDone: () => void
  onBusyChange: (busy: boolean) => void
}) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: BUDGET_KEY })
  const { data: categories } = useQuery(categoriesQuery)

  const save = useMutation({
    mutationFn: (body: {
      category_id: string
      amount: number
      date: string
      note: string
    }) =>
      transaction
        ? // A blank note clears it.
          api('patch', '/api/v1/budget/transactions/{id}', {
            path: { id: transaction.id },
            body,
          })
        : api('post', '/api/v1/budget/transactions', {
            body: { ...body, note: body.note || undefined },
          }),
  })

  const form = useForm({
    defaultValues: {
      category_id: transaction?.category.id ?? '',
      amount: transaction ? String(transaction.amount) : '',
      date: transaction?.date ?? todayJakarta(),
      note: transaction?.note ?? '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value, formApi }) => {
      const body = {
        category_id: value.category_id,
        amount: +value.amount,
        date: value.date,
        note: value.note.trim(),
      }
      onBusyChange(true)
      try {
        await save.mutateAsync(body)
        toast.success(
          savedToast(transaction ? 'updated' : 'added', body.date, month),
        )
        void refresh()
        onDone()
      } catch (e) {
        const env = apiEnvelope(e)
        const code = apiCode(e)
        const known = Object.entries(env?.errors ?? {}).filter(([k]) =>
          (FIELDS as readonly string[]).includes(k),
        )
        if (code === 'validation_failed' && known.length > 0)
          formApi.setErrorMap({
            onSubmit: {
              form: undefined,
              fields: Object.fromEntries(
                known.map(([k, message]) => [k, { message }]),
              ),
            },
          })
        else if (code === 'transaction_not_found') {
          toast.info(
            'This transaction no longer exists. The list was refreshed.',
          )
          void refresh()
          onDone()
        } else if (code === 'category_not_found') {
          toast.info('This category no longer exists. Pick another one.')
          void queryClient.invalidateQueries({
            queryKey: categoriesQuery.queryKey,
          })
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

  if (categories?.length === 0)
    return (
      <div className="flex flex-col gap-3">
        <p className="font-medium">Create a category first</p>
        <p className="text-sm text-muted-foreground">
          Transactions need a category.
        </p>
        <DialogFooter>
          <Button render={<Link to="/budget/categories" />} onClick={onDone}>
            Go to Categories
          </Button>
        </DialogFooter>
      </div>
    )

  const items = (categories ?? []).map((c) => ({
    value: c.id,
    label: `${c.name} · ${c.direction === 'income' ? 'Income' : 'Expense'}`,
  }))

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="category_id">
          {(field) => {
            const invalid = !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="tx-category">Category</FieldLabel>
                <Select
                  value={field.state.value || null}
                  items={items}
                  onValueChange={(v) => field.handleChange(v ?? '')}
                >
                  <SelectTrigger
                    id="tx-category"
                    className="h-11 w-full md:h-8"
                    aria-invalid={invalid}
                  >
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((i) => (
                      <SelectItem key={i.value} value={i.value}>
                        {i.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="amount">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="tx-amount">Amount</FieldLabel>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Rp</span>
                  <Input
                    id="tx-amount"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    className="h-11 md:h-8"
                    value={field.state.value && grouped(+field.state.value)}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(cleanAmount(e.target.value))
                    }
                    aria-invalid={invalid}
                  />
                </div>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="date">
          {(field) => {
            const invalid = !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="tx-date">Date</FieldLabel>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        id="tx-date"
                        variant="outline"
                        className="h-11 w-full justify-start font-normal md:h-8"
                        aria-invalid={invalid}
                      />
                    }
                  >
                    <CalendarIcon />
                    {field.state.value
                      ? format(parseISO(field.state.value), 'PPP')
                      : 'Pick a date'}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={
                        field.state.value
                          ? parseISO(field.state.value)
                          : undefined
                      }
                      defaultMonth={
                        field.state.value
                          ? parseISO(field.state.value)
                          : undefined
                      }
                      onSelect={(d) => {
                        if (d) field.handleChange(format(d, 'yyyy-MM-dd'))
                      }}
                    />
                  </PopoverContent>
                </Popover>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="note">
          {(field) => {
            const invalid = !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="tx-note">Note (optional)</FieldLabel>
                <Textarea
                  id="tx-note"
                  autoComplete="off"
                  className="field-sizing-fixed min-h-24 resize-y"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
                <FieldDescription className="text-right tabular-nums">
                  {field.state.value.trim().length}/{NOTE_MAX}
                </FieldDescription>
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
                {isSubmitting ? 'Saving…' : transaction ? 'Save' : 'Add'}
              </Button>
            </DialogFooter>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}
