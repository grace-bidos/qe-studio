# Supabase Integration (Archived)

The FastAPI modules that previously handled Supabase authentication,
storage, and database access were archived on October 28, 2025 while the
integration is paused.

## Archived Files

- `middleware.py` – original Supabase JWT middleware
- `supabase_client.py` – singleton Supabase client helper

These files preserve the exact implementation that was active before the
cleanup so they can be restored quickly when Supabase support resumes.

To reinstate the integration:

1. Move the archived files back into `apps/python-api/auth/` and
   `apps/python-api/services/` respectively.
2. Revert the stub modules (`services/integration_state.py`,
   `services/qe_calculator.py`, and the API routers) to their previous
   behaviour using the archived code as reference.
3. Restore the Supabase packages in `apps/python-api/requirements.txt` and
   re-enable the environment variables described in the project README.

Keep this directory for reference only; it is not imported by the runtime.
