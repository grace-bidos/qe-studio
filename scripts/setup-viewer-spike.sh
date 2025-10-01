#!/usr/bin/env bash

set -euo pipefail

REPO_ROOT=$(git rev-parse --show-toplevel)
WORKTREE_PATH="${REPO_ROOT}/../qe-studio-viewer-spike"
BRANCH_NAME="spike/molecular-viewer-comparison"

if git show-ref --verify --quiet "refs/heads/${BRANCH_NAME}"; then
  echo "Branch ${BRANCH_NAME} already exists."
else
  echo "Creating branch ${BRANCH_NAME} from origin/main..."
  git fetch origin
  git branch "${BRANCH_NAME}" origin/main
fi

if [ -d "${WORKTREE_PATH}" ]; then
  echo "Worktree ${WORKTREE_PATH} already present."
else
  echo "Adding worktree at ${WORKTREE_PATH}..."
  git worktree add "${WORKTREE_PATH}" "${BRANCH_NAME}"
fi

cat <<"EOT"

Next steps:
1. cd ../qe-studio-viewer-spike
2. npm install (if isolated dependencies are needed)
3. Implement PoC under src/app/viewer-lab/

EOT
