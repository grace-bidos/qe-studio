"""ZPE振動解析関連のAPIルーター"""

from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status

from auth.middleware import get_current_user
from models.responses import ZPEAtom, ZPEPreviewResponse
from services.supabase_client import get_supabase_client
from services.zpe_parser import build_preview_from_bytes


router = APIRouter()


@router.get("/preview/{file_id}", response_model=ZPEPreviewResponse)
async def preview_zpe_input(
    file_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
):
    """QE入力ファイルを解析し、ZPE計算のための原子情報を返す"""

    supabase = get_supabase_client()

    record_response = (
        supabase.table("qe_files")
        .select("*")
        .eq("id", file_id)
        .eq("user_id", user["id"])
        .limit(1)
        .execute()
    )

    if record_response.error or not record_response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QE input file not found",
        )

    file_record = record_response.data[0]

    if file_record.get("file_type") not in {"INPUT", "input"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ZPE preview is only available for QE input files",
        )

    storage_response = supabase.storage.from_("qe-files").download(file_record["file_path"])

    if storage_response.error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to download QE input file: {storage_response.error.message}",
        )

    try:
        preview = build_preview_from_bytes(storage_response.data)
    except Exception as exc:  # pylint: disable=broad-except
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Failed to parse QE input: {exc}",
        ) from exc

    atoms = [
        ZPEAtom(
            index=atom.index,
            element=atom.element,
            position=atom.position,
            fixed=atom.fixed,
        )
        for atom in preview.atoms
    ]

    return ZPEPreviewResponse(
        file_id=file_record["id"],
        filename=file_record["filename"],
        formula=preview.formula,
        natoms=preview.natoms,
        atoms=atoms,
        system_params=preview.system_params,
        electrons_params=preview.electrons_params,
        kpoints=preview.kpoints,
        cell_parameters=preview.cell_parameters,
        warnings=preview.warnings,
    )
