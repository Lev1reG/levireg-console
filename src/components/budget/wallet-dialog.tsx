import { z } from 'zod'
import { FormDialog } from '#/components/form-dialog'
import { setFieldErrors, useAppForm } from '#/components/form'
import { Input } from '#/components/ui/input'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import {
  AMOUNT_MAX,
  BUDGET_KEY,
  balanceAfterOpening,
  cleanSignedAmount,
  formatRupiah,
  grouped,
} from '#/lib/budget'
import type { Wallet } from '#/lib/budget'

const MAX = 50
const FIELDS = ['name', 'opening_balance'] as const
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(MAX, `Name must be at most ${MAX} characters.`),
  opening_balance: z
    .string()
    .refine(
      (v) => Math.abs(Number(v) || 0) <= AMOUNT_MAX,
      `Opening balance must be at most Rp ${grouped(AMOUNT_MAX)}.`,
    ),
})

// "-" is a half-typed negative: parses as 0.
const parseOpening = (s: string) => Number(s) || 0
const display = (s: string) =>
  s === '-' ? s : s && `${s[0] === '-' ? '-' : ''}${grouped(+s)}`

// `wallet` set = edit, unset = add.
export function WalletDialog({
  open,
  wallet,
  onOpenChange,
}: {
  open: boolean
  wallet?: Wallet
  onOpenChange: (open: boolean) => void
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={wallet ? 'Edit wallet' : 'Add wallet'}
      description="Names are unique, ignoring letter case."
    >
      {(props) => <WalletForm wallet={wallet} {...props} />}
    </FormDialog>
  )
}

function WalletForm({
  wallet,
  onDone,
  onBusyChange,
}: {
  wallet?: Wallet
  onDone: () => void
  onBusyChange: (busy: boolean) => void
}) {
  const { run } = useWrite(
    (body: { name: string; opening_balance: number }) =>
      wallet
        ? api('patch', '/api/v1/budget/wallets/{id}', {
            path: { id: wallet.id },
            body,
          })
        : api('post', '/api/v1/budget/wallets', { body }),
    {
      success: () => (wallet ? 'Wallet updated' : 'Wallet added'),
      refresh: BUDGET_KEY,
      onDone,
      onFieldErrors: (errors) => setFieldErrors(form, errors),
      validation: { fields: FIELDS },
      codes: {
        wallet_name_taken: {
          kind: 'field',
          field: 'name',
          message: 'A wallet with this name already exists.',
        },
        wallet_not_found: {
          kind: 'gone',
          message: 'This wallet no longer exists. The list was refreshed.',
        },
      },
      retry: () => void form.handleSubmit(),
    },
    onBusyChange,
  )

  const form = useAppForm({
    defaultValues: {
      name: wallet?.name ?? '',
      opening_balance:
        wallet && wallet.opening_balance !== 0
          ? String(wallet.opening_balance)
          : '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      await run({
        name: value.name.trim(),
        opening_balance: parseOpening(value.opening_balance),
      })
    },
  })

  return (
    <form.AppForm>
      <form.Form>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name" placeholder="Cash" max={MAX} />
          )}
        </form.AppField>
        <form.AppField name="opening_balance">
          {(field) => (
            <field.FieldShell
              label="Opening balance"
              hint={
                wallet && (
                  <form.Subscribe selector={(s) => s.values.opening_balance}>
                    {(v) => (
                      <p className="text-sm text-muted-foreground">
                        Balance after saving:{' '}
                        <span className="tabular-nums">
                          {formatRupiah(
                            balanceAfterOpening(wallet, parseOpening(v)),
                          )}
                        </span>
                      </p>
                    )}
                  </form.Subscribe>
                )
              }
            >
              {(id) => (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Rp</span>
                  <Input
                    id={id}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    className="h-11 md:h-8"
                    value={display(field.state.value)}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(cleanSignedAmount(e.target.value))
                    }
                    aria-invalid={!field.state.meta.isValid}
                  />
                </div>
              )}
            </field.FieldShell>
          )}
        </form.AppField>
        <form.SubmitFooter
          label={wallet ? 'Save' : 'Add'}
          pendingLabel="Saving…"
          onCancel={onDone}
        />
      </form.Form>
    </form.AppForm>
  )
}
