import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiPage } from './api'
import { PAGING_DEFAULTS, pagingShape } from './paging'

// Every users query key starts with this, so one invalidation refreshes them all.
export const USERS_KEY = ['users']

export type Status = 'all' | 'pending' | 'approved'

export const DEFAULT_SEARCH = { ...PAGING_DEFAULTS, status: 'all' } as const

// Bad values fall back to defaults; /users never shows an error page for them.
export const usersSearchSchema = z.object({
  status: z.enum(['all', 'pending', 'approved']).catch('all'),
  ...pagingShape,
})

export type UsersSearch = z.infer<typeof usersSearchSchema>

export const usersListQuery = ({ status, page, per_page }: UsersSearch) =>
  queryOptions({
    queryKey: ['users', 'list', { status, page, perPage: per_page }],
    queryFn: () =>
      apiPage('get', '/api/v1/users', {
        query: {
          status: status === 'all' ? undefined : status,
          page,
          per_page,
        },
      }),
  })

export const usersCountQuery = (status: 'pending' | 'approved') =>
  queryOptions({
    queryKey: ['users', 'count', status],
    queryFn: async () =>
      (
        await apiPage('get', '/api/v1/users', {
          query: { status, per_page: 1 },
        })
      ).meta.total,
  })
