"""
Integration state helpers used when optional services (e.g. Supabase) are disabled.
"""

from fastapi import HTTPException, status

SUPABASE_DISABLED_MESSAGE = (
    "Supabase integration is temporarily disabled. "
    "Refer to docs/archive/python-api-supabase for the previous implementation."
)


def raise_supabase_disabled() -> None:
    """Raise a standardized error for disabled Supabase features."""
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=SUPABASE_DISABLED_MESSAGE,
    )
