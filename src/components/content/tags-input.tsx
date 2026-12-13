import { useState } from 'react'
import { X } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Input } from '#/components/ui/input'

// Removable-tag input: Enter, comma or blur commits the typed text.
export function TagsInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string
  value: string[]
  onChange: (tags: string[]) => void
  invalid?: boolean
}) {
  const [draft, setDraft] = useState('')
  const commit = () => {
    const t = draft.trim()
    setDraft('')
    if (t && !value.includes(t)) onChange([...value, t])
  }
  return (
    <div className="flex flex-col gap-2">
      <Input
        id={id}
        value={draft}
        placeholder="Type a technology, press Enter"
        autoComplete="off"
        aria-invalid={invalid}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            commit()
          }
        }}
      />
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((t) => (
            <li key={t}>
              <Badge variant="secondary" className="gap-1">
                {t}
                <button
                  type="button"
                  aria-label={`Remove ${t}`}
                  className="rounded-full hover:text-destructive"
                  onClick={() => onChange(value.filter((x) => x !== t))}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
