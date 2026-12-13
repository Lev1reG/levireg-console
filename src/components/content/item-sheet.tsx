import { Suspense, lazy, useRef, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import { Skeleton } from '#/components/ui/skeleton'
import { Textarea } from '#/components/ui/textarea'
import { FieldGroup } from '#/components/ui/field'
import { setFieldErrors, useAppForm } from '#/components/form'
import { TagsInput } from '#/components/content/tags-input'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import {
  COLLECTIONS,
  CONTENT_CODES,
  CONTENT_KEY,
  EMPLOYMENT_TYPES,
  emptyForm,
  formToInput,
  itemToForm,
  validateForm,
} from '#/lib/content'
import type { CollectionSlug, ContentItemInput } from '#/lib/content'
import type { components } from '#/lib/api.gen'

const MarkdownEditor = lazy(
  () => import('#/components/content/markdown-editor'),
)

type Item = components['schemas']['ContentItem']

const EMPLOYMENT_ITEMS = EMPLOYMENT_TYPES.map((v) => ({ value: v, label: v }))

// Mount to open, unmount to close; `key` it per item so the form resets.
// `item` set = edit, unset = add.
export function ItemSheet({
  slug,
  item,
  onClose,
}: {
  slug: CollectionSlug
  item?: Item
  onClose: () => void
}) {
  const { label, singular, fields } = COLLECTIONS[slug]
  const [busy, setBusy] = useState(false)
  const [alert, setAlert] = useState<string>()
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const keepRef = useRef<HTMLButtonElement>(null)

  const { run } = useWrite(
    (body: ContentItemInput) =>
      item
        ? api('patch', '/api/v1/content/{collection}/{id}', {
            path: { collection: slug, id: item.id },
            body,
          })
        : api('post', '/api/v1/content/{collection}', {
            path: { collection: slug },
            body,
          }),
    {
      success: () => (item ? 'Changes saved' : 'Item added'),
      refresh: CONTENT_KEY,
      onDone: onClose,
      onFieldErrors: ({ form: formError, ...rest }) => {
        setAlert(formError)
        if (Object.keys(rest).length > 0) setFieldErrors(form, rest)
      },
      codes: CONTENT_CODES,
      validation: { fields: fields.map((f) => f.name) },
    },
    setBusy,
  )

  const form = useAppForm({
    defaultValues: item ? itemToForm(fields, item) : emptyForm(fields),
    validators: {
      onSubmit: ({ value }) => {
        const errors = validateForm(fields, value)
        return Object.keys(errors).length > 0
          ? {
              fields: Object.fromEntries(
                Object.entries(errors).map(([k, message]) => [k, { message }]),
              ),
            }
          : undefined
      },
    },
    onSubmit: async ({ value }) => {
      setAlert(undefined)
      await run(formToInput(fields, value))
    },
  })

  const requestClose = () => {
    if (busy) return
    if (!form.state.isDefaultValue) setConfirmDiscard(true)
    else onClose()
  }

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent
          className="data-[side=right]:sm:max-w-lg"
          showCloseButton={!busy}
        >
          <SheetHeader>
            <SheetTitle>
              {item ? 'Edit' : 'Add'} {singular}
            </SheetTitle>
            <SheetDescription>
              {label} · saved items reach the website on the next Publish.
            </SheetDescription>
          </SheetHeader>
          <form.AppForm>
            <form
              noValidate
              id="content-item-form"
              className="flex-1 overflow-y-auto px-4"
              onSubmit={(e) => {
                e.preventDefault()
                void form.handleSubmit()
              }}
            >
              <FieldGroup>
                {fields.map((f) => (
                  <form.AppField key={f.name} name={f.name}>
                    {(field) => (
                      <field.FieldShell
                        label={f.required ? f.label : `${f.label} (optional)`}
                        hint={
                          f.help && (
                            <p className="text-xs text-muted-foreground">
                              {f.help}
                            </p>
                          )
                        }
                      >
                        {(id) => {
                          const invalid = !field.state.meta.isValid
                          const v = field.state.value
                          if (f.kind === 'tags')
                            return (
                              <TagsInput
                                id={id}
                                value={v as string[]}
                                invalid={invalid}
                                onChange={field.handleChange}
                              />
                            )
                          if (f.kind === 'markdown')
                            return (
                              <Suspense
                                fallback={<Skeleton className="h-40 w-full" />}
                              >
                                <MarkdownEditor
                                  id={id}
                                  value={v as string}
                                  invalid={invalid}
                                  onChange={field.handleChange}
                                  onBlur={field.handleBlur}
                                />
                              </Suspense>
                            )
                          if (f.kind === 'select')
                            return (
                              <Select
                                value={v as string}
                                items={EMPLOYMENT_ITEMS}
                                onValueChange={(next) =>
                                  field.handleChange(next ?? '')
                                }
                              >
                                <SelectTrigger
                                  id={id}
                                  className="h-11 w-full md:h-8"
                                  aria-invalid={invalid}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {EMPLOYMENT_ITEMS.map((i) => (
                                    <SelectItem key={i.value} value={i.value}>
                                      {i.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )
                          const Control =
                            f.kind === 'textarea' ? Textarea : Input
                          return (
                            <Control
                              id={id}
                              name={f.name}
                              autoComplete="off"
                              value={v}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value)
                              }
                              aria-invalid={invalid}
                            />
                          )
                        }}
                      </field.FieldShell>
                    )}
                  </form.AppField>
                ))}
              </FieldGroup>
            </form>
            {alert && (
              <p role="alert" className="px-4 text-sm text-destructive">
                {alert}
              </p>
            )}
            <SheetFooter>
              <form.Subscribe selector={(s) => s.isSubmitting}>
                {(submitting) => (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={requestClose}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      form="content-item-form"
                      disabled={submitting}
                    >
                      {submitting ? 'Saving…' : item ? 'Save' : 'Add'}
                    </Button>
                  </>
                )}
              </form.Subscribe>
            </SheetFooter>
          </form.AppForm>
        </SheetContent>
      </Sheet>
      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent initialFocus={keepRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your edits to this {singular} have not been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={keepRef}>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onClose}>
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
