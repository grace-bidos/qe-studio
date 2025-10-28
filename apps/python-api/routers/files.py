"""ファイル管理ルーター (Supabase 停止中のスタブ実装)。"""

from fastapi import APIRouter, File, UploadFile

from models.responses import (
    FileUploadResponse,
    ValidationResponse,
    ConversionRequest,
    ConversionResponse,
)
from services.integration_state import raise_supabase_disabled

router = APIRouter()


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    file_type: str = "input",
):
    """Supabase 停止中のため利用不可。"""
    raise_supabase_disabled()


@router.get("/list")
async def list_files(
    file_type: str | None = None,
    limit: int = 50,
    offset: int = 0,
):
    raise_supabase_disabled()


@router.get("/{file_id}/validate", response_model=ValidationResponse)
async def validate_file(
    file_id: str,
):
    raise_supabase_disabled()


@router.post("/{file_id}/convert", response_model=ConversionResponse)
async def convert_file(
    file_id: str,
    request: ConversionRequest,
):
    raise_supabase_disabled()


@router.delete("/{file_id}")
async def delete_file(
    file_id: str,
):
    raise_supabase_disabled()
