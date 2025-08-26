Key project commands

Frontend (Next.js / T3)
- dev: `npm run dev` (Next.js with Turbo)
- build: `npm run build`
- check: `npm run check` (ESLint + TypeScript noEmit)
- format check: `npm run format:check`
- db generate: `npm run db:generate`
- db migrate (deploy): `npm run db:migrate`
- db push: `npm run db:push`
- db studio: `npm run db:studio`

Python backend (FastAPI)
- simple app (dev): `python python-backend/start_simple.py`
- alt simple app: `python python-backend/simple_app.py`
- run app module (uvicorn): `python -m uvicorn python-backend.app:app --host 0.0.0.0 --port 8000`

Tests
- vitest (frontend): `npx vitest`
- playwright e2e: `npx playwright test`

Notes
- Repo contains both Next.js (T3 Stack) frontend and FastAPI backend under `python-backend/`.
