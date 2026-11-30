import { create, useStore } from 'zustand'
import { persist } from 'zustand/middleware'
import { cleanAmount } from '#/lib/budget'
import {
  NAME_MAX,
  clearAmounts,
  fillRest,
  newAllocation,
  parseAmount,
  setAmount,
  setPct,
  template503020,
} from '#/lib/planner'
import type { Allocation } from '#/lib/planner'

type PlannerState = {
  salary: string
  allocations: Allocation[]
  setSalary: (raw: string) => void
  add: () => void
  remove: (id: string) => void
  rename: (id: string, name: string) => void
  setAmount: (id: string, raw: string) => void
  setPct: (id: string, raw: string) => void
  fillRest: (id: string) => void
  applyTemplate: () => void
  clearAmounts: () => void
}

const edit = (
  rows: Allocation[],
  id: string,
  fn: (a: Allocation) => Allocation,
) => rows.map((a) => (a.id === id ? fn(a) : a))

const createPlannerStore = (username: string) =>
  create<PlannerState>()(
    persist(
      (set) => ({
        salary: '',
        allocations: [],
        setSalary: (raw) => set({ salary: cleanAmount(raw) }),
        add: () =>
          set((s) => ({ allocations: [...s.allocations, newAllocation()] })),
        remove: (id) =>
          set((s) => ({
            allocations: s.allocations.filter((a) => a.id !== id),
          })),
        rename: (id, name) =>
          set((s) => ({
            allocations: edit(s.allocations, id, (a) => ({
              ...a,
              name: name.slice(0, NAME_MAX),
            })),
          })),
        setAmount: (id, raw) =>
          set((s) => ({
            allocations: edit(s.allocations, id, (a) => setAmount(a, raw)),
          })),
        setPct: (id, raw) =>
          set((s) => ({
            allocations: edit(s.allocations, id, (a) => setPct(a, raw)),
          })),
        fillRest: (id) =>
          set((s) => ({
            allocations: fillRest(parseAmount(s.salary), s.allocations, id),
          })),
        applyTemplate: () => set({ allocations: template503020() }),
        clearAmounts: () =>
          set((s) => ({ allocations: clearAmounts(s.allocations) })),
      }),
      {
        // One plan per User on a shared browser.
        name: `planner:${username}`,
        partialize: (s) => ({ salary: s.salary, allocations: s.allocations }),
      },
    ),
  )

// Stores live for the tab's lifetime, one per username, so signing in as
// someone else never reads or overwrites the previous User's plan.
const stores = new Map<string, ReturnType<typeof createPlannerStore>>()

export function usePlannerStore<T>(
  username: string,
  selector: (s: PlannerState) => T,
) {
  let store = stores.get(username)
  if (!store) stores.set(username, (store = createPlannerStore(username)))
  return useStore(store, selector)
}
