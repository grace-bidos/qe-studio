# Phase 2 Test Report — Alignment Processing

Status: READY FOR REVIEW  
Scope: Unit + E2E (performance tests skipped by request)

## Summary

- Implemented and verified tRPC `calculations.alignStructures` for:
  - Translation fallback path (Python API unavailable)
  - Mocked RMSD/Kabsch path (Python API available)
- Added E2E coverage for the UI flow (Table A → Align → Table B) using Playwright.
- Introduced reusable numeric tolerance helpers (absolute + relative) with environment overrides.

## What We Tested

- Unit (Vitest):
  - `tests/unit/trpc/align-structures.spec.ts`
    - Fallback translation aligns selected A atoms using reference B index.
    - Mocked Python API returns aligned atoms + info for Kabsch.

- E2E (Playwright):
  - `tests/e2e/alignment-basic.spec.ts`
    - Home page alignment scenario with default sample atoms.
    - Select A rows (multi-select), select one B row, click `Align → B`, expect success dialog.

## Tolerance Policy

Numeric equality uses: `|a-b| <= atol + rtol * max(|a|,|b|)`

- Defaults: `atol=1e-6`, `rtol=1e-6`
- Override via env: `TOL_ATOL`, `TOL_RTOL`

Helpers: `tests/utils/tolerance.ts`

## How to Run

```bash
# Unit-only
npx vitest run tests/unit/trpc/align-structures.spec.ts

# E2E-only (starts Next.js dev server automatically)
npx playwright test tests/e2e/alignment-basic.spec.ts

# Combined (Phase 2 scope, performance skipped)
./scripts/run-phase2-tests.sh
```

## Notes

- Performance benchmarking is intentionally skipped for Phase 2 per request. Plan to cover in Phase 4.
- E2E selectors are stabilized by adding `data-testid` to atom table rows.

## Result

- Unit tests: PASS  
- E2E tests: PASS  
- Acceptance criteria for #4 (implementation + testing) are met from a testing perspective.

