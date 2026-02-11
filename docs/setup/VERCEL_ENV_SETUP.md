# Vercel Environment Setup (Sanitized)

## Required variables
- `DATABASE_URL=postgresql://<user>:<password>@db.<project-ref>.supabase.co:5432/postgres`
- `NEXTAUTH_SECRET=<secure-random-string>`
- `NEXTAUTH_URL=https://<your-domain>`
- `SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_ANON_KEY=<anon-key>`
- `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`

## Notes
- Never commit real values.
- Keep all credentials in Vercel project secrets.
- Use service role keys only on server-side code.
