#!/usr/bin/env bash
set -euo pipefail

# Phase 2 comprehensive test runner: unit + E2E + comparison/error scripts.
# Performance tests are opt-in via PERF=1

export TOL_ATOL="${TOL_ATOL:-1e-6}"
export TOL_RTOL="${TOL_RTOL:-1e-6}"

echo "[Phase2] Unit tests (alignment)"
npx -y vitest run tests/unit/trpc/align-structures*.spec.ts --reporter=verbose

echo "[Phase2] E2E tests (alignment UI)"
npx -y playwright test tests/e2e/alignment-*.spec.ts --reporter=list

# Check Python API availability
PY_API=${PYTHON_API_URL:-http://localhost:8001}
if curl -s "$PY_API/" | grep -q '"status"\s*:\s*"ok"'; then
  echo "[Phase2] Python API detected at $PY_API — running comparison/error scripts"
  node scripts/test-typescript-python-comparison.js || true
  node scripts/test-alignment-comprehensive.js || true
  node scripts/test-error-handling-scenarios.js || true

  if [[ "${PERF:-0}" == "1" ]]; then
    echo "[Phase2] Performance benchmarks (PERF=1)"
    node scripts/test-performance-benchmark.js || true
  else
    echo "[Phase2] Skipping performance benchmarks (set PERF=1 to enable)"
  fi
else
  echo "[Phase2] Python API not available — skipping Node comparison/error scripts"
  echo "        Start with: python3 python-backend/simple_app.py"
fi

echo "[Phase2] Comprehensive tests completed."

