# Keep lib/budget as one module

An architecture review proposed splitting `src/lib/budget.ts` into Month (Asia/Jakarta calendar) and Money (Rupiah) modules. We kept it whole: both groups of helpers are used only by Budget code, and `budget.test.ts` already covers all of them through one interface, so a split would only move code between files without concentrating complexity. Revisit if a feature outside Budget needs the Jakarta calendar or Rupiah formatting.

**Revisit trigger fired:** the Salary Planner is the first feature outside Budget to need Rupiah formatting. It imports `grouped`, `formatRupiah` and `cleanAmount` from `lib/budget` (a few helpers), so splitting Money out is still not worth it. It uses nothing from the Jakarta calendar.
