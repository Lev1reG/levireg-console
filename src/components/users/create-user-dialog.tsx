import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import axios from 'axios'
import { Eye, EyeOff } from 'lucide-react'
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
import { api, apiEnvelope } from '#/lib/api'

const MSG = {
  username:
    'Username must be 3–32 characters: lowercase letters, digits, and underscores.',
  email: 'Enter a valid email address.',
  name: 'Display name is required.',
  password: 'Password must be 8–256 characters.',
}

const schema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^[a-z0-9_]{3,32}$/, MSG.username),
    email: z.string().trim().pipe(z.email(MSG.email)),
    name: z.string().trim().min(1, MSG.name),
    password: z.string().min(8, MSG.password).max(256, MSG.password),
    confirm: z.string().min(1, 'Confirm your password.'),
    role: z.enum(['member', 'superadmin']),
  })
  .refine((v) => v.confirm === '' || v.confirm === v.password, {
    path: ['confirm'],
    message: 'Passwords do not match.',
  })

type Values = z.infer<typeof schema>
type FieldName = keyof Values

const TEXT_FIELDS = [
  {
    name: 'username',
    label: 'Username',
    placeholder: 'rani_putri',
    type: 'text',
  },
  {
    name: 'email',
    label: 'Email',
    placeholder: 'rani@example.com',
    type: 'email',
  },
  {
    name: 'name',
    label: 'Display name',
    placeholder: 'Rani Putri',
    type: 'text',
  },
] as const

const USERS_KEY = ['users']

function focusFirstInvalid() {
  // Wait for React to paint aria-invalid after the error map update.
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(
        '[data-slot="create-user-form"] [aria-invalid="true"]',
      )
      ?.focus(),
  )
}

function CreateUserForm({
  onDone,
  onBusyChange,
}: {
  onDone: () => void
  onBusyChange: (busy: boolean) => void
}) {
  const queryClient = useQueryClient()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string>()

  const create = useMutation({
    mutationFn: (body: {
      username: string
      email: string
      name: string
      password: string
      role: Values['role']
    }) => api('post', '/api/v1/users', { body }),
  })

  const form = useForm({
    defaultValues: {
      username: '',
      email: '',
      name: '',
      password: '',
      confirm: '',
      role: 'member' as Values['role'],
    },
    validators: { onSubmit: schema },
    onSubmitInvalid: focusFirstInvalid,
    onSubmit: async ({ value, formApi }) => {
      setFormError(undefined)
      onBusyChange(true)
      const body = {
        username: value.username.trim(),
        email: value.email.trim(),
        name: value.name.trim(),
        password: value.password,
        role: value.role,
      }
      const fieldError = (name: FieldName, message: string) => {
        formApi.setErrorMap({
          onSubmit: { form: undefined, fields: { [name]: { message } } },
        })
        focusFirstInvalid()
      }
      try {
        await create.mutateAsync(body)
        toast.success(`@${body.username} created and approved`)
        void queryClient.invalidateQueries({ queryKey: USERS_KEY })
        onDone()
      } catch (e) {
        const env = apiEnvelope(e)
        if (env?.code === 'username_taken')
          return fieldError('username', 'Username is already taken.')
        if (env?.code === 'email_taken')
          return fieldError('email', 'Email is already taken.')
        if (env?.code === 'validation_failed') {
          const known = Object.entries(env.errors ?? {}).filter(
            ([k]) => k in MSG,
          )
          if (known.length > 0) {
            formApi.setErrorMap({
              onSubmit: {
                form: undefined,
                fields: Object.fromEntries(
                  known.map(([k]) => [
                    k,
                    { message: MSG[k as keyof typeof MSG] },
                  ]),
                ),
              },
            })
            focusFirstInvalid()
          }
          if (
            known.length < Object.keys(env.errors ?? {}).length ||
            known.length === 0
          )
            setFormError('Something went wrong on the server. Try again.')
          return
        }
        // 403/401 are handled globally; the dialog unmounts with the page.
        if (env?.code === 'forbidden' || env?.code === 'unauthorized') return
        setFormError(
          axios.isAxiosError(e) && !e.response
            ? "Couldn't reach the server. Try again."
            : 'Something went wrong on the server. Try again.',
        )
      } finally {
        onBusyChange(false)
      }
    },
  })

  const passwordType = showPassword ? 'text' : 'password'

  return (
    <form
      noValidate
      data-slot="create-user-form"
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        {TEXT_FIELDS.map(({ name, label, placeholder, type }) => (
          <form.Field key={name} name={name}>
            {(field) => {
              const invalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor={`cu-${name}`}>{label}</FieldLabel>
                  <Input
                    id={`cu-${name}`}
                    name={name}
                    type={type}
                    autoComplete="off"
                    placeholder={placeholder}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={invalid}
                  />
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              )
            }}
          </form.Field>
        ))}

        <form.Field name="password">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="cu-password">Password</FieldLabel>
                <div className="relative">
                  <Input
                    id="cu-password"
                    name="password"
                    type={passwordType}
                    autoComplete="new-password"
                    className="pr-10"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={invalid}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-0 right-0 text-muted-foreground"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
                {invalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : (
                  <FieldDescription>8–256 characters.</FieldDescription>
                )}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="confirm">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="cu-confirm">Confirm password</FieldLabel>
                <Input
                  id="cu-confirm"
                  name="confirm"
                  type={passwordType}
                  autoComplete="new-password"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="role">
          {(field) => (
            <Field>
              <FieldLabel id="cu-role-label">Role</FieldLabel>
              <ToggleGroup
                variant="outline"
                aria-labelledby="cu-role-label"
                value={[field.state.value]}
                // Single select; an empty value means a deselect click, which is ignored.
                onValueChange={(v) =>
                  v[0] && field.handleChange(v[0] as Values['role'])
                }
              >
                <ToggleGroupItem value="member">Member</ToggleGroupItem>
                <ToggleGroupItem value="superadmin">Superadmin</ToggleGroupItem>
              </ToggleGroup>
              {field.state.value === 'superadmin' && (
                <FieldDescription>
                  Superadmins have full control. The role can't be changed after
                  creation.
                </FieldDescription>
              )}
            </Field>
          )}
        </form.Field>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <div className="flex flex-col gap-2">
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
                  {isSubmitting ? 'Creating…' : 'Create User'}
                </Button>
              </DialogFooter>
              {formError && <FieldError errors={[{ message: formError }]} />}
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  )
}

export function CreateUserDialog({
  open,
  onOpenChange,
}: {
  open: boolean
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
      <DialogContent
        className="max-h-[90svh] overflow-y-auto sm:max-w-[480px]"
        showCloseButton={!busy}
      >
        <DialogHeader>
          <DialogTitle>Create User</DialogTitle>
          <DialogDescription>
            Users created here are approved immediately and can sign in right
            away.
          </DialogDescription>
        </DialogHeader>
        <CreateUserForm
          onDone={() => onOpenChange(false)}
          onBusyChange={setBusy}
        />
      </DialogContent>
    </Dialog>
  )
}
