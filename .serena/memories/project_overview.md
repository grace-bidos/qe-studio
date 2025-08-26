Project purpose and stack

- Purpose: QE Studio web app with Next.js frontend and a Python FastAPI backend for Quantum Espresso-related file processing and scientific computing workflows.
- Frontend stack: Next.js (T3 Stack), TypeScript, tRPC, Prisma, Playwright, Vitest, ESLint, Prettier.
- Backend stack: Python (FastAPI, Uvicorn), domain modules under `python-backend/` (routers, services, models), uses scientific libraries (ASE, NumPy, Pymatgen) per docs and code references.
- Repo structure: `src/` (frontend app), `python-backend/` (API), `tests/`, `docs/`, configuration files at root.
- Entry points: Next.js app via `npm run dev`; FastAPI via `python python-backend/start_simple.py` or `uvicorn python-backend.app:app`.
- CI/Dev tools: Playwright (`playwright.config.ts`), Vitest (`vitest.config.ts`), ESLint (`eslint.config.js`), Prettier (`prettier.config.js`), Prisma migrations (under `prisma/`).
