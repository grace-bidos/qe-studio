# Phase 2 Test Report — Alignment Processing

Status: READY FOR REVIEW  
Scope: Unit + E2E + Optional Node scripts (performance optional)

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
  - `tests/unit/trpc/align-structures.errors.spec.ts`
    - Validation errors on invalid inputs (no refs, bad target count, OOB, unknown method) via fallback path.

- E2E (Playwright):
  - `tests/e2e/alignment-basic.spec.ts`
    - Home page alignment scenario with default sample atoms.
    - Select A rows (multi-select), select one B row, click `Align → B`, expect success dialog.
  - `tests/e2e/alignment-errors.spec.ts`
    - UI validations when A not selected or B reference missing.

## Tolerance Policy

Numeric equality uses: `|a-b| <= atol + rtol * max(|a|,|b|)`

- Defaults: `atol=1e-6`, `rtol=1e-6`
- Override via env: `TOL_ATOL`, `TOL_RTOL`

Helpers: `tests/utils/tolerance.ts`

## How to Run

```bash
// Unit-only (all alignment unit tests)
npx vitest run apps/web/tests/unit/trpc/align-structures*.spec.ts

// E2E-only (alignment flows)
npx playwright test apps/web/tests/e2e/alignment-*.spec.ts

// Combined (Phase 2 scope; perf skipped)
./tools/scripts/run-phase2-tests.sh

// Comprehensive (runs Node comparison/error scripts if Python API is up)
// Start API: python3 apps/python-api/simple_app.py
./tools/scripts/run-phase2-comprehensive.sh            # PERF=1 to include perf
```

## Notes

- Performance benchmarking is intentionally skipped for Phase 2 per request. Plan to cover in Phase 4.
- E2E selectors are stabilized by adding `data-testid` to atom table rows.

## Result

- Unit tests: PASS  
- E2E tests: PASS  
- Node comparison/error scripts: Optional, run locally when Python API available  
- Acceptance criteria for #4 and #8: covered from a testing perspective.
