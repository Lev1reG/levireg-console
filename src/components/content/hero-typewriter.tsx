import { useEffect, useState } from 'react'

// Same cycle as the website's TypewriterCycle: type, pause, delete, next.
const TYPING_MS = 100
const DELETING_MS = 50
const PAUSE_MS = 3000

export function HeroTypewriter({ phrases }: { phrases: string[] }) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [phase, setPhase] = useState<'typing' | 'paused' | 'deleting'>('typing')

  // Phrases are edited live, so the index can point past the end.
  const phrase = phrases.length > 0 ? phrases[index % phrases.length] : ''

  useEffect(() => {
    if (phrases.length === 0) return
    const delay =
      phase === 'paused'
        ? PAUSE_MS
        : phase === 'typing'
          ? TYPING_MS
          : DELETING_MS
    const t = setTimeout(() => {
      if (phase === 'paused') setPhase('deleting')
      else if (phase === 'typing') {
        if (text.length < phrase.length)
          setText(phrase.slice(0, text.length + 1))
        else setPhase('paused')
      } else if (text.length > 0) setText(text.slice(0, -1))
      else {
        setPhase('typing')
        setIndex((i) => (i + 1) % phrases.length)
      }
    }, delay)
    return () => clearTimeout(t)
  }, [phase, text, phrase, phrases.length])

  return (
    <span className="block min-h-8 text-2xl font-semibold tracking-tight">
      {text || (phrases.length === 0 ? 'First phrase' : '​')}
      <span className="ml-1 animate-pulse">|</span>
    </span>
  )
}
