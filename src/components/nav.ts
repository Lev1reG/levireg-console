import {
  CalendarDays,
  Calculator,
  LayoutDashboard,
  Tags,
  Users,
  Wallet,
  WalletCards,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  title: string
  to: string
  icon: LucideIcon
  superadminOnly?: true
}
export type NavGroup = { label: string; items: NavItem[] }

// Add a menu = add an entry here.
export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ title: 'Dashboard', to: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Finance',
    items: [
      { title: 'Budget', to: '/budget', icon: Wallet },
      { title: 'Monthly Summary', to: '/budget/summary', icon: CalendarDays },
      { title: 'Salary Planner', to: '/planner', icon: Calculator },
      { title: 'Wallets', to: '/budget/wallets', icon: WalletCards },
      { title: 'Categories', to: '/budget/categories', icon: Tags },
    ],
  },
  {
    label: 'Management',
    items: [
      { title: 'Users', to: '/users', icon: Users, superadminOnly: true },
    ],
  },
]
