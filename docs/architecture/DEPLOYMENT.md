# Deployment (Sanitized)

## Environment
- Store all runtime secrets in deployment platform secret manager.
- Do not commit production URLs, credentials, or personal identifiers.

## Required secrets
- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Deployment validation
1. Application starts without missing env vars.
2. Database connection health check passes.
3. Authentication flow succeeds.
