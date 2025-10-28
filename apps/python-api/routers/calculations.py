"""計算管理ルーター (Supabase 停止中のスタブ)。"""

from fastapi import APIRouter

from models.responses import CalculationRequest, CalculationResponse
from services.integration_state import raise_supabase_disabled

router = APIRouter()


@router.post("/start", response_model=CalculationResponse)
async def start_calculation(request: CalculationRequest):
    raise_supabase_disabled()


@router.get("/list")
async def list_calculations(
    status_filter: str | None = None,
    calculation_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    raise_supabase_disabled()


@router.get("/{calculation_id}", response_model=CalculationResponse)
async def get_calculation(calculation_id: str):
    raise_supabase_disabled()


@router.delete("/{calculation_id}")
async def cancel_calculation(calculation_id: str):
    raise_supabase_disabled()


@router.get("/{calculation_id}/results")
async def get_calculation_results(calculation_id: str):
    raise_supabase_disabled()
