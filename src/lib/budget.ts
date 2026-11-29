import { queryOptions } from '@tanstack/react-query'
import { api } from './api'
import type { components } from './api.gen'

export type Category = components['schemas']['Category']
export type Direction = components['schemas']['Direction']

// Every budget query key starts with this, so one invalidation refreshes them all.
export const BUDGET_KEY = ['budget']

export const categoriesQuery = queryOptions({
  queryKey: [...BUDGET_KEY, 'categories'],
  queryFn: () => api('get', '/api/v1/budget/categories'),
})
