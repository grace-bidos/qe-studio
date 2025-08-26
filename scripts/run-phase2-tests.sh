#!/usr/bin/env bash
set -euo pipefail

# Phase 2 test runner (unit + E2E). Performance tests intentionally skipped.

export TOL_ATOL="${TOL_ATOL:-1e-6}"
export TOL_RTOL="${TOL_RTOL:-1e-6}"

echo "[Phase2] Running unit tests (tRPC alignment)…"
npx -y vitest run tests/unit/trpc/align-structures.spec.ts --reporter=verbose

echo "[Phase2] Running E2E tests (alignment UI)…"
npx -y playwright test tests/e2e/alignment-basic.spec.ts --reporter=list

echo "[Phase2] All selected tests completed."

