import { useId } from 'react'
import { createFormHook, createFormHookContexts } from '@tanstack/react-form'
import type { ComponentProps, ReactNode } from 'react'
import { DialogFooter } from '#/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '#/components/ui/field'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'

export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()

// Label, error and invalid styling for one field. Every error, client or
// server, appears after submit, so a field is invalid exactly when it has one.
// `children` receives the id to put on the input.
function FieldShell({
  id: idProp,
  label,
  group,
  hint,
  footer,
  children,
}: {
  // Overrides the generated id, for inputs that need a stable one.
  id?: string
  label: string
  // A group of controls (e.g. toggles): the label names it instead of an input.
  group?: boolean
  // Shown while the field is valid; replaced by the error otherwise.
  hint?: ReactNode
  // Always shown, below the error.
  footer?: ReactNode
  children: (id: string) => ReactNode
}) {
  const field = useFieldContext<unknown>()
  const generated = useId()
  const id = idProp ?? generated
  const invalid = !field.state.meta.isValid
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={group ? undefined : id} id={`${id}-label`}>
        {label}
      </FieldLabel>
      {children(id)}
      {invalid ? <FieldError errors={field.state.meta.errors} /> : hint}
      {footer}
    </Field>
  )
}

function TextField({
  label,
  placeholder,
  type = 'text',
  max,
}: {
  label: string
  placeholder?: string
  type?: 'text' | 'email'
  // Shows a character counter when set.
  max?: number
}) {
  const field = useFieldContext<string>()
  return (
    <FieldShell
      label={label}
      footer={
        max && (
          <FieldDescription className="text-right tabular-nums">
            {field.state.value.trim().length}/{max}
          </FieldDescription>
        )
      }
    >
      {(id) => (
        <Input
          id={id}
          name={field.name}
          type={type}
          autoComplete="off"
          placeholder={placeholder}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={!field.state.meta.isValid}
        />
      )}
    </FieldShell>
  )
}

// Single select; an empty value means a deselect click, which is ignored.
function ToggleField({
  label,
  options,
  hint,
}: {
  label: string
  options: readonly { value: string; label: string }[]
  hint?: ReactNode
}) {
  const field = useFieldContext<string>()
  return (
    <FieldShell label={label} group hint={hint}>
      {(id) => (
        <ToggleGroup
          variant="outline"
          aria-labelledby={`${id}-label`}
          value={[field.state.value]}
          onValueChange={(v) => v[0] && field.handleChange(v[0])}
        >
          {options.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
    </FieldShell>
  )
}

function Form({ children, ...props }: ComponentProps<'form'>) {
  const form = useFormContext()
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void form.handleSubmit()
      }}
      {...props}
    >
      <FieldGroup>{children}</FieldGroup>
    </form>
  )
}

function SubmitFooter({
  label,
  pendingLabel,
  onCancel,
}: {
  label: string
  pendingLabel: string
  onCancel: () => void
}) {
  const form = useFormContext()
  return (
    <form.Subscribe selector={(s) => s.isSubmitting}>
      {(isSubmitting) => (
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? pendingLabel : label}
          </Button>
        </DialogFooter>
      )}
    </form.Subscribe>
  )
}

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { FieldShell, TextField, ToggleField },
  formComponents: { Form, SubmitFooter },
})

// Shows server field errors on the form, as a failed submit would.
export function setFieldErrors(
  form: {
    setErrorMap: (map: {
      onSubmit: {
        form: undefined
        fields: Record<string, { message: string }>
      }
    }) => void
  },
  errors: Record<string, string>,
) {
  form.setErrorMap({
    onSubmit: {
      form: undefined,
      fields: Object.fromEntries(
        Object.entries(errors).map(([k, message]) => [k, { message }]),
      ),
    },
  })
}
