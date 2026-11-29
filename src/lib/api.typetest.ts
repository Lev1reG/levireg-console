// Type-level tests for `api`, enforced by `pnpm exec tsc --noEmit`. Never imported or run.
import { api } from './api'
import type { components } from './api.gen'

type User = components['schemas']['User']
type Category = components['schemas']['Category']
type Transaction = components['schemas']['Transaction']
type MonthlySummary = components['schemas']['MonthlySummary']
type Equal<TActual, TExpected> =
  (<T>() => T extends TActual ? 1 : 2) extends <T>() => T extends TExpected
    ? 1
    : 2
    ? true
    : false
const assert = <T extends true>(_?: T) => {}

export async function apiTypeTests() {
  const me = await api('get', '/api/v1/auth/me')
  assert<Equal<typeof me, User>>()

  const users = await api('get', '/api/v1/users', {
    query: { status: 'pending', page: 2 },
  })
  assert<Equal<typeof users, Array<User>>>()

  await api('post', '/api/v1/auth/login', {
    body: { username: 'u', password: 'p' },
  })
  await api('post', '/api/v1/users/{username}/approve', {
    path: { username: 'u' },
  })

  const categories = await api('get', '/api/v1/budget/categories')
  assert<Equal<typeof categories, Array<Category>>>()
  const created = await api('post', '/api/v1/budget/categories', {
    body: { name: 'Food', direction: 'expense' },
  })
  assert<Equal<typeof created, Category>>()
  const updated = await api('patch', '/api/v1/budget/categories/{id}', {
    path: { id: 'x' },
    body: { name: 'Eats' },
  })
  assert<Equal<typeof updated, Category>>()
  await api('delete', '/api/v1/budget/categories/{id}', { path: { id: 'x' } })
  const summary = await api('get', '/api/v1/budget/summary', {
    query: { month: '2026-11' },
  })
  assert<Equal<typeof summary, MonthlySummary>>()
  const txs = await api('get', '/api/v1/budget/transactions')
  assert<Equal<typeof txs, Array<Transaction>>>()

  // @ts-expect-error missing id
  await api('delete', '/api/v1/budget/categories/{id}')
  // @ts-expect-error wrong method for path
  await api('post', '/api/v1/budget/categories/{id}', { path: { id: 'x' } })
  // @ts-expect-error wrong body
  await api('post', '/api/v1/auth/login', { body: { username: 'u' } })
  // @ts-expect-error missing body
  await api('post', '/api/v1/auth/login')
  // @ts-expect-error wrong method for path
  await api('get', '/api/v1/auth/login')
  // @ts-expect-error unknown path
  await api('get', '/api/v1/nope')
  // @ts-expect-error missing path param
  await api('post', '/api/v1/users/{username}/approve')
  // @ts-expect-error wrong path param name
  await api('post', '/api/v1/users/{username}/approve', { path: { id: 'u' } })
  // @ts-expect-error bad query enum
  await api('get', '/api/v1/users', { query: { status: 'banned' } })
  // @ts-expect-error body on a path without one
  await api('get', '/api/v1/auth/me', { body: { x: 1 } })
}
