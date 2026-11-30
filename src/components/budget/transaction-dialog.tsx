import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { z } from 'zod'
import { FormDialog } from '#/components/form-dialog'
import { setFieldErrors, useAppForm } from '#/components/form'
import { Button } from '#/components/ui/button'
import { Calendar } from '#/components/ui/calendar'
import { DialogFooter } from '#/components/ui/dialog'
import { FieldDescription } from '#/components/ui/field'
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
import { meQuery } from '#/lib/auth'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import {
  AMOUNT_MAX,
  BUDGET_KEY,
  NOTE_MAX,
  categoriesQuery,
  cleanAmount,
  defaultWalletId,
  grouped,
  savedToast,
  todayJakarta,
  walletsQuery,
} from '#/lib/budget'
import type { Transaction } from '#/lib/budget'
import { useBudgetStore } from '#/stores/budget'

const schema = z.object({
  category_id: z.string().min(1, 'Choose a category.'),
  wallet_id: z.string().min(1, 'Choose a wallet.'),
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

const FIELDS = ['category_id', 'wallet_id', 'amount', 'date', 'note'] as const

// `transaction` set = edit, unset = add. `month` (YYYY-MM) is the month being
// viewed; saving outside it names the saved month in the toast. `defaultDate`
// (YYYY-MM-DD) prefills adds only; it defaults to today.
export function TransactionDialog({
  open,
  transaction,
  month,
  defaultDate,
  onOpenChange,
}: {
  open: boolean
  transaction?: Transaction
  month?: string
  defaultDate?: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={transaction ? 'Edit Transaction' : 'Add Transaction'}
      description="The category decides whether this is income or expense."
    >
      {(props) => (
        <TransactionForm
          transaction={transaction}
          month={month}
          defaultDate={defaultDate}
          {...props}
        />
      )}
    </FormDialog>
  )
}

function TransactionForm({
  transaction,
  month,
  defaultDate,
  onDone,
  onBusyChange,
}: {
  transaction?: Transaction
  month?: string
  defaultDate?: string
  onDone: () => void
  onBusyChange: (busy: boolean) => void
}) {
  const { data: categories } = useQuery(categoriesQuery)
  const { data: wallets } = useQuery(walletsQuery)
  const { username } = useSuspenseQuery(meQuery).data
  const lastWalletId = useBudgetStore(username, (s) => s.lastWalletId)
  const setLastWalletId = useBudgetStore(username, (s) => s.setLastWalletId)

  const { run } = useWrite(
    (body: {
      category_id: string
      wallet_id: string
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
    {
      success: (body) =>
        savedToast(transaction ? 'updated' : 'added', body.date, month),
      refresh: BUDGET_KEY,
      onDone,
      onFieldErrors: (errors) => setFieldErrors(form, errors),
      validation: { fields: FIELDS },
      codes: {
        transaction_not_found: {
          kind: 'gone',
          message: 'This transaction no longer exists. The list was refreshed.',
        },
        category_not_found: {
          kind: 'info',
          message: 'This category no longer exists. Pick another one.',
          refresh: categoriesQuery.queryKey,
        },
        wallet_not_found: {
          kind: 'field',
          field: 'wallet_id',
          message: 'This wallet no longer exists. Pick another one.',
          refresh: walletsQuery.queryKey,
        },
      },
      retry: () => void form.handleSubmit(),
    },
    onBusyChange,
  )

  const form = useAppForm({
    defaultValues: {
      category_id: transaction?.category.id ?? '',
      wallet_id: transaction?.wallet.id ?? '',
      amount: transaction ? String(transaction.amount) : '',
      date: transaction?.date ?? defaultDate ?? todayJakarta(),
      note: transaction?.note ?? '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const ok = await run({
        category_id: value.category_id,
        wallet_id: value.wallet_id,
        amount: +value.amount,
        date: value.date,
        note: value.note.trim(),
      })
      if (ok) setLastWalletId(value.wallet_id)
    },
  })

  // Adds: preselect once Wallets load, unless the User already chose one.
  useEffect(() => {
    if (transaction || !wallets || form.getFieldValue('wallet_id')) return
    form.setFieldValue('wallet_id', defaultWalletId(wallets, lastWalletId))
  }, [transaction, wallets, lastWalletId, form])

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

  if (wallets?.length === 0)
    return (
      <div className="flex flex-col gap-3">
        <p className="font-medium">
          You need a wallet before you can record transactions.
        </p>
        <DialogFooter>
          <Button render={<Link to="/budget/wallets" />} onClick={onDone}>
            Go to Wallets
          </Button>
        </DialogFooter>
      </div>
    )

  const items = (categories ?? []).map((c) => ({
    value: c.id,
    label: `${c.name} · ${c.direction === 'income' ? 'Income' : 'Expense'}`,
  }))

  const walletItems = (wallets ?? []).map((w) => ({
    value: w.id,
    label: w.name,
  }))

  const date = (value: string) => (value ? parseISO(value) : undefined)

  return (
    <form.AppForm>
      <form.Form>
        <form.AppField name="category_id">
          {(field) => (
            <field.FieldShell label="Category">
              {(id) => (
                <Select
                  value={field.state.value || null}
                  items={items}
                  onValueChange={(v) => field.handleChange(v ?? '')}
                >
                  <SelectTrigger
                    id={id}
                    className="h-11 w-full md:h-8"
                    aria-invalid={!field.state.meta.isValid}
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
              )}
            </field.FieldShell>
          )}
        </form.AppField>

        <form.AppField name="wallet_id">
          {(field) => (
            <field.FieldShell label="Wallet">
              {(id) => (
                <Select
                  value={field.state.value || null}
                  items={walletItems}
                  onValueChange={(v) => field.handleChange(v ?? '')}
                >
                  <SelectTrigger
                    id={id}
                    className="h-11 w-full md:h-8"
                    aria-invalid={!field.state.meta.isValid}
                  >
                    <SelectValue placeholder="Select a wallet" />
                  </SelectTrigger>
                  <SelectContent>
                    {walletItems.map((i) => (
                      <SelectItem key={i.value} value={i.value}>
                        {i.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </field.FieldShell>
          )}
        </form.AppField>

        <form.AppField name="amount">
          {(field) => (
            <field.FieldShell label="Amount">
              {(id) => (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Rp</span>
                  <Input
                    id={id}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    className="h-11 md:h-8"
                    value={field.state.value && grouped(+field.state.value)}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(cleanAmount(e.target.value))
                    }
                    aria-invalid={!field.state.meta.isValid}
                  />
                </div>
              )}
            </field.FieldShell>
          )}
        </form.AppField>

        <form.AppField name="date">
          {(field) => (
            <field.FieldShell label="Date">
              {(id) => (
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        id={id}
                        variant="outline"
                        className="h-11 w-full justify-start font-normal md:h-8"
                        aria-invalid={!field.state.meta.isValid}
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
                      selected={date(field.state.value)}
                      defaultMonth={date(field.state.value)}
                      onSelect={(d) => {
                        if (d) field.handleChange(format(d, 'yyyy-MM-dd'))
                      }}
                    />
                  </PopoverContent>
                </Popover>
              )}
            </field.FieldShell>
          )}
        </form.AppField>

        <form.AppField name="note">
          {(field) => (
            <field.FieldShell
              label="Note (optional)"
              footer={
                <FieldDescription className="text-right tabular-nums">
                  {field.state.value.trim().length}/{NOTE_MAX}
                </FieldDescription>
              }
            >
              {(id) => (
                <Textarea
                  id={id}
                  autoComplete="off"
                  className="field-sizing-fixed min-h-24 resize-y"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={!field.state.meta.isValid}
                />
              )}
            </field.FieldShell>
          )}
        </form.AppField>

        <form.SubmitFooter
          label={transaction ? 'Save' : 'Add'}
          pendingLabel="Saving…"
          onCancel={onDone}
        />
      </form.Form>
    </form.AppForm>
  )
}
