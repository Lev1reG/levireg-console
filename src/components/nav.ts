import {
  BriefcaseBusiness,
  CalendarDays,
  Calculator,
  FolderGit2,
  GraduationCap,
  Map,
  Sparkles,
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
    label: 'Content',
    items: [
      {
        title: 'Hero',
        to: '/content/hero',
        icon: Sparkles,
        superadminOnly: true,
      },
      {
        title: 'Work experience',
        to: '/content/work-experiences',
        icon: BriefcaseBusiness,
        superadminOnly: true,
      },
      {
        title: 'Education',
        to: '/content/education',
        icon: GraduationCap,
        superadminOnly: true,
      },
      {
        title: 'Projects',
        to: '/content/projects',
        icon: FolderGit2,
        superadminOnly: true,
      },
      {
        title: 'Journey',
        to: '/content/journey',
        icon: Map,
        superadminOnly: true,
      },
    ],
  },
  {
    label: 'Management',
    items: [
      { title: 'Users', to: '/users', icon: Users, superadminOnly: true },
    ],
  },
]
