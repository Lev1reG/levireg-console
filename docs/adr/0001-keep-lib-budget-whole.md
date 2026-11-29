# Keep lib/budget as one module

An architecture review proposed splitting `src/lib/budget.ts` into Month (Asia/Jakarta calendar) and Money (Rupiah) modules. We kept it whole: the Month and Money helpers have no callers in common, nothing imports one without the other's neighbours breaking, and `budget.test.ts` already covers everything through one interface, so a split only moves code between files without concentrating complexity. Revisit if a second feature outside Budget needs either the Jakarta calendar or Rupiah formatting.
