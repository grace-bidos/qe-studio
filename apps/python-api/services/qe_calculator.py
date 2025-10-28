"""Stubbed Quantum Espresso calculation service.

The previous Supabase-backed implementation is archived under
``docs/archive/python-api-supabase/``.  The methods in this class now
raise a standardized 503 error while the integration is suspended.
"""

from typing import Any, Dict, Optional

from services.integration_state import raise_supabase_disabled


class QECalculator:
    """Placeholder calculator that signals the suspended integration."""

    async def start_calculation_async(
        self,
        calculation_id: str,
        input_file_record: Dict[str, Any],
        parameters: Optional[Dict[str, Any]] = None,
    ) -> None:
        raise_supabase_disabled()

    async def cancel_calculation(self, calculation_id: str) -> None:
        raise_supabase_disabled()

    async def parse_output_file(self, output_file_id: str) -> Dict[str, Any]:
        raise_supabase_disabled()
