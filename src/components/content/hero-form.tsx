import { useRef, useState } from 'react'
import { useBlocker } from '@tanstack/react-router'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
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
import { Card, CardContent } from '#/components/ui/card'
import { FieldError, FieldGroup } from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { HeroTypewriter } from '#/components/content/hero-typewriter'
import { setFieldErrors, useAppForm } from '#/components/form'
import { useWrite } from '#/hooks/use-write'
import { api } from '#/lib/api'
import {
  CONTENT_CODES,
  CONTENT_KEY,
  heroToInput,
  validateHero,
} from '#/lib/content'
import type { Hero } from '#/lib/content'

export function HeroForm({ hero }: { hero: Hero }) {
  const [alert, setAlert] = useState<string>()
  const stayRef = useRef<HTMLButtonElement>(null)

  const { run } = useWrite(
    (body: Hero) => api('put', '/api/v1/content/hero', { body }),
    {
      success: () => 'Hero saved',
      refresh: CONTENT_KEY,
      onFieldErrors: ({ form: formError, ...rest }) => {
        setAlert(formError)
        if (Object.keys(rest).length > 0) setFieldErrors(form, rest)
      },
      codes: CONTENT_CODES,
      validation: { fields: ['phrases', 'description'] },
    },
  )

  const form = useAppForm({
    defaultValues: hero,
    validators: {
      onSubmit: ({ value }) => {
        const errors = validateHero(value)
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
      const input = heroToInput(value)
      // Reset to what was sent, so the form is clean again until the next edit.
      if (await run(input)) form.reset(input)
    },
  })

  const blocker = useBlocker({
    shouldBlockFn: () => !form.state.isDefaultValue,
    enableBeforeUnload: () => !form.state.isDefaultValue,
    withResolver: true,
  })

  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <form.AppForm>
          <form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
          >
            <FieldGroup>
              <form.Field name="phrases" mode="array">
                {(list) => (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="text-sm font-medium">Phrases</legend>
                    {list.state.value.map((_, i) => (
                      <form.AppField key={i} name={`phrases[${i}]`}>
                        {(field) => (
                          <field.FieldShell label={`Phrase ${i + 1}`}>
                            {(id) => (
                              <div className="flex gap-1">
                                <Input
                                  id={id}
                                  autoComplete="off"
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  onChange={(e) =>
                                    field.handleChange(e.target.value)
                                  }
                                  aria-invalid={!field.state.meta.isValid}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Move phrase ${i + 1} up`}
                                  disabled={i === 0}
                                  onClick={() => list.moveValue(i, i - 1)}
                                >
                                  <ArrowUp />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Move phrase ${i + 1} down`}
                                  disabled={i === list.state.value.length - 1}
                                  onClick={() => list.moveValue(i, i + 1)}
                                >
                                  <ArrowDown />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`Remove phrase ${i + 1}`}
                                  onClick={() => void list.removeValue(i)}
                                >
                                  <Trash2 />
                                </Button>
                              </div>
                            )}
                          </field.FieldShell>
                        )}
                      </form.AppField>
                    ))}
                    {!list.state.meta.isValid && (
                      <FieldError errors={list.state.meta.errors} />
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() => list.pushValue('')}
                    >
                      <Plus data-icon="inline-start" />
                      Add phrase
                    </Button>
                  </fieldset>
                )}
              </form.Field>
              <form.AppField name="description">
                {(field) => (
                  <field.FieldShell label="Description">
                    {(id) => (
                      <Textarea
                        id={id}
                        className="resize-y"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={!field.state.meta.isValid}
                      />
                    )}
                  </field.FieldShell>
                )}
              </form.AppField>
            </FieldGroup>
            {alert && (
              <p role="alert" className="text-sm text-destructive">
                {alert}
              </p>
            )}
            <form.Subscribe
              selector={(s) => [s.isSubmitting, s.isDefaultValue] as const}
            >
              {([submitting, clean]) => (
                <div className="flex items-center gap-2">
                  <Button type="submit" disabled={submitting || clean}>
                    {submitting ? 'Saving…' : 'Save'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting || clean}
                    onClick={() => {
                      setAlert(undefined)
                      form.reset(hero)
                    }}
                  >
                    Discard changes
                  </Button>
                  {!clean && (
                    <span
                      role="status"
                      className="text-sm text-muted-foreground"
                    >
                      Unsaved changes
                    </span>
                  )}
                </div>
              )}
            </form.Subscribe>
          </form>
        </form.AppForm>

        <form.Subscribe selector={(s) => s.values}>
          {(v) => (
            <Card aria-label="Preview">
              <CardContent className="flex flex-col gap-2">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Preview
                </p>
                <HeroTypewriter
                  phrases={v.phrases.map((p) => p.trim()).filter(Boolean)}
                />
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {v.description.trim() || 'Description'}
                </p>
              </CardContent>
            </Card>
          )}
        </form.Subscribe>
      </div>

      <AlertDialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
      >
        <AlertDialogContent initialFocus={stayRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your edits to the Hero have not been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={stayRef}>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => blocker.proceed?.()}
            >
              Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
