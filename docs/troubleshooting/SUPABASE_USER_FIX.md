# Supabase User Troubleshooting (Sanitized)

## Symptom
Application cannot authenticate or connect to Supabase.

## Checks
1. Confirm `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set in runtime secrets.
2. Confirm `DATABASE_URL` format is valid and credentials are current.
3. Verify network access from deployment environment to Supabase host.

## Recovery
1. Rotate compromised credentials.
2. Update secret manager values.
3. Redeploy and validate connection.
