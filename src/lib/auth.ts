import { queryOptions } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { ForbiddenError, api } from './api'

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { skipAuthRedirect?: boolean }
    mutationMeta: { skipAuthRedirect?: boolean }
  }
}

// Signed in means this query succeeded. Its callers own the redirect.
export const meQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: () => api('get', '/api/v1/auth/me'),
  meta: { skipAuthRedirect: true },
})

// For route beforeLoad: Members reach the same No access path as an API 403.
export async function requireSuperadmin(queryClient: QueryClient) {
  const me = await queryClient.query({ ...meQuery, staleTime: 'static' })
  if (me.role !== 'superadmin') throw new ForbiddenError()
}
