"""分子構造ルーター (Supabase 停止中のスタブ)。"""

from fastapi import APIRouter

from models.responses import (
    StructureResponse,
    ConversionRequest,
    ConversionResponse,
)
from services.integration_state import raise_supabase_disabled

router = APIRouter()


@router.get("/{file_id}/info", response_model=StructureResponse)
async def get_structure_info(file_id: str):
    raise_supabase_disabled()


@router.post("/{file_id}/convert", response_model=ConversionResponse)
async def convert_structure(file_id: str, request: ConversionRequest):
    raise_supabase_disabled()


@router.get("/{file_id}/visualization")
async def get_visualization_data(
    file_id: str,
    format: str = "json",
):
    raise_supabase_disabled()

