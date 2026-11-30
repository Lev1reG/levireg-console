import { create, useStore } from 'zustand'
import { persist } from 'zustand/middleware'

type BudgetState = {
  lastWalletId: string | undefined
  setLastWalletId: (id: string) => void
}

const createBudgetStore = (username: string) =>
  create<BudgetState>()(
    persist(
      (set) => ({
        lastWalletId: undefined,
        setLastWalletId: (lastWalletId) => set({ lastWalletId }),
      }),
      // Per User on a shared browser, like the planner store.
      { name: `budget:${username}` },
    ),
  )

const stores = new Map<string, ReturnType<typeof createBudgetStore>>()

export function useBudgetStore<T>(
  username: string,
  selector: (s: BudgetState) => T,
) {
  let store = stores.get(username)
  if (!store) stores.set(username, (store = createBudgetStore(username)))
  return useStore(store, selector)
}
