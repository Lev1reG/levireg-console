import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { buttonVariants } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { usersCountQuery } from '#/lib/users'

export function PendingUsersCard() {
  const { data: pending } = useQuery(usersCountQuery('pending'))
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending users</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tabular-nums">
          {pending ?? '–'}
        </div>
        <p className="text-sm text-muted-foreground">Waiting for approval</p>
      </CardContent>
      <CardFooter>
        <Link
          to="/users"
          search={{ status: 'pending', page: 1, per_page: 20 }}
          className={buttonVariants({
            variant: 'outline',
            className: 'h-11 md:h-8',
          })}
        >
          Review users
        </Link>
      </CardFooter>
    </Card>
  )
}
