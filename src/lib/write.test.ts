import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { runWrite } from './write'
import type { WriteDeps, WritePolicy } from './write'
import type { Code } from './api'

const apiError = (code: Code, errors?: Record<string, string>) =>
  new AxiosError('fail', undefined, undefined, undefined, {
    status: 400,
    statusText: '',
    headers: {},
    config: {} as never,
    data: { code, errors },
  })

type Call = [string, ...unknown[]]

// Records every effect in order so tests can assert the sequence.
function fakes() {
  const calls: Call[] = []
  type ErrorOpts = Parameters<WriteDeps['toast']['error']>[1]
  let errorOpts: ErrorOpts | undefined
  const deps: WriteDeps = {
    toast: {
      success: (m) => void calls.push(['success', m]),
      info: (m) => void calls.push(['info', m]),
      error: (m, opts) => {
        errorOpts = opts
        calls.push(['error', m])
      },
    },
    queryClient: {
      invalidateQueries: (filters) => {
        calls.push(['refresh', filters?.queryKey])
        return Promise.resolve()
      },
    },
  }
  return { deps, calls, errorOpts: () => errorOpts! }
}

const fail = (e: unknown) => () => Promise.reject(e)

const base = (calls: Call[]): WritePolicy<string> => ({
  success: (input) => `saved ${input}`,
  refresh: ['k'],
  onDone: () => void calls.push(['done']),
})

describe('runWrite', () => {
  it('on success: toast, close, then awaited refresh', async () => {
    const { deps, calls } = fakes()
    const ok = await runWrite(deps, () => Promise.resolve(), base(calls), 'x')
    expect(ok).toBe(true)
    expect(calls).toEqual([
      ['success', 'saved x'],
      ['done'],
      ['refresh', ['k']],
    ])
  })

  it('gone: info toast, refresh, close', async () => {
    const { deps, calls } = fakes()
    const ok = await runWrite(
      deps,
      fail(apiError('user_not_found')),
      {
        ...base(calls),
        codes: { user_not_found: { kind: 'gone', message: 'Gone.' } },
      },
      'x',
    )
    expect(ok).toBe(false)
    expect(calls).toEqual([['info', 'Gone.'], ['refresh', ['k']], ['done']])
  })

  it('field: calls onFieldErrors, no toast', async () => {
    const { deps, calls } = fakes()
    const seen: unknown[] = []
    await runWrite(
      deps,
      fail(apiError('username_taken')),
      {
        ...base(calls),
        onFieldErrors: (e) => void seen.push(e),
        codes: {
          username_taken: {
            kind: 'field',
            field: 'username',
            message: 'Taken.',
          },
        },
      },
      'x',
    )
    expect(seen).toEqual([{ username: 'Taken.' }])
    expect(calls).toEqual([])
  })

  it('info: toast and optional refresh, stays open', async () => {
    const { deps, calls } = fakes()
    await runWrite(
      deps,
      fail(apiError('category_not_found')),
      {
        ...base(calls),
        codes: {
          category_not_found: {
            kind: 'info',
            message: 'Pick another.',
            refresh: ['cats'],
          },
        },
      },
      'x',
    )
    expect(calls).toEqual([
      ['info', 'Pick another.'],
      ['refresh', ['cats']],
    ])
  })

  it('refresh: no toast, no close', async () => {
    const { deps, calls } = fakes()
    await runWrite(
      deps,
      fail(apiError('forbidden')),
      { ...base(calls), codes: { forbidden: { kind: 'refresh' } } },
      'x',
    )
    expect(calls).toEqual([['refresh', ['k']]])
  })

  it('401 and 403 are silent; only refresh may override 403', async () => {
    for (const code of ['unauthorized', 'forbidden'] as const) {
      const { deps, calls } = fakes()
      const ok = await runWrite(
        deps,
        fail(apiError(code)),
        {
          ...base(calls),
          // gone is ignored for these codes
          codes: { [code]: { kind: 'gone', message: 'no' } },
        },
        'x',
      )
      expect(ok).toBe(false)
      expect(calls).toEqual([])
    }
    const { deps, calls } = fakes()
    await runWrite(
      deps,
      fail(apiError('unauthorized')),
      { ...base(calls), codes: { unauthorized: { kind: 'refresh' } } },
      'x',
    )
    expect(calls).toEqual([])
  })

  it('unknown error: sticky toast; Try again re-runs the same input', async () => {
    const { deps, calls, errorOpts } = fakes()
    const inputs: string[] = []
    const mutate = (i: string) => {
      inputs.push(i)
      return inputs.length === 1
        ? Promise.reject(new Error('boom'))
        : Promise.resolve()
    }
    await runWrite(deps, mutate, base(calls), 'a')
    expect(calls).toEqual([['error', 'Something went wrong.']])
    expect(errorOpts()).toMatchObject({
      duration: Infinity,
      action: { label: 'Try again' },
    })
    errorOpts().action.onClick()
    await new Promise((r) => setTimeout(r))
    expect(inputs).toEqual(['a', 'a'])
    expect(calls).toContainEqual(['success', 'saved a'])
  })

  it('Try again uses the retry override', async () => {
    const { deps, calls, errorOpts } = fakes()
    let retried = 0
    await runWrite(
      deps,
      fail(new Error('boom')),
      { ...base(calls), retry: () => void retried++ },
      'a',
    )
    errorOpts().action.onClick()
    expect(retried).toBe(1)
  })

  it('validation_failed: known fields applied with mapped copy', async () => {
    const { deps, calls } = fakes()
    const seen: unknown[] = []
    await runWrite(
      deps,
      fail(apiError('validation_failed', { name: 'server msg' })),
      {
        ...base(calls),
        onFieldErrors: (e) => void seen.push(e),
        validation: { fields: ['name'], message: (f) => `local ${f}` },
      },
      'x',
    )
    expect(seen).toEqual([{ name: 'local name' }])
    expect(calls).toEqual([])
  })

  it('validation_failed: unknown or no known fields also show the toast', async () => {
    const { deps, calls } = fakes()
    const seen: unknown[] = []
    const policy: WritePolicy<string> = {
      ...base(calls),
      onFieldErrors: (e) => void seen.push(e),
      validation: { fields: ['name'] },
    }
    await runWrite(
      deps,
      fail(apiError('validation_failed', { name: 'bad', zzz: 'huh' })),
      policy,
      'x',
    )
    expect(seen).toEqual([{ name: 'bad' }])
    expect(calls).toEqual([['error', 'Something went wrong.']])

    const second = fakes()
    await runWrite(
      second.deps,
      fail(apiError('validation_failed', { zzz: 'huh' })),
      policy,
      'x',
    )
    expect(second.calls).toEqual([['error', 'Something went wrong.']])
  })

  it('codes may depend on the input', async () => {
    const { deps, calls } = fakes()
    await runWrite(
      deps,
      fail(apiError('user_not_found')),
      {
        ...base(calls),
        codes: (input) => ({
          user_not_found: { kind: 'info', message: `${input} missing` },
        }),
      },
      'bob',
    )
    expect(calls).toEqual([['info', 'bob missing']])
  })

  it('resolves false instead of throwing when the mutation throws', async () => {
    const { deps, calls } = fakes()
    await expect(
      runWrite(deps, fail(new Error('x')), base(calls), 'x'),
    ).resolves.toBe(false)
  })
})
