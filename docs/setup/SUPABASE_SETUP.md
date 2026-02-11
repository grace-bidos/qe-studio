# Supabase Setup (Sanitized)

## Connection string format
`postgresql://<user>:<password>@db.<project-ref>.supabase.co:5432/postgres`

## Setup checklist
1. Create a Supabase project.
2. Copy project URL and API keys from project settings.
3. Store credentials in secret managers (not in Git).
4. Verify database connectivity from application runtime.

## Security checklist
- Rotate credentials if they were ever committed.
- Restrict service role key usage to backend-only contexts.
- Use least-privilege DB users for non-admin operations.
