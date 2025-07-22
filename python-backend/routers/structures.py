"""
分子構造処理ルーター
分子構造の変換、解析、可視化データ生成
"""

from fastapi import APIRouter, HTTPException, Depends, status
from typing import Dict, Any, Optional, List

from auth.middleware import get_current_user
from models.responses import (
    StructureResponse,
    ConversionRequest,
    ConversionResponse,
    ValidationResponse
)
from services.structure_processor import StructureProcessor
from services.supabase_client import get_supabase_client

router = APIRouter()
structure_processor = StructureProcessor()


@router.get("/{file_id}/info", response_model=StructureResponse)
async def get_structure_info(
    file_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    構造ファイルの詳細情報を取得
    
    Args:
        file_id: ファイルID
        user: 認証済みユーザー情報
        
    Returns:
        StructureResponse: 構造情報
    """
    try:
        supabase = get_supabase_client()
        
        # ファイル情報を取得
        response = supabase.table("qe_files").select("*").eq("id", file_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        file_record = response.data[0]
        
        # ファイル内容を取得
        storage_response = supabase.storage.from_("qe-files").download(file_record["file_path"])
        
        if storage_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to download file: {storage_response.error.message}"
            )
        
        # 構造解析
        structure_info = await structure_processor.analyze_structure(
            storage_response.data,
            file_record["filename"],
            file_record["file_type"]
        )
        
        return StructureResponse(
            structure_id=file_id,
            formula=structure_info["formula"],
            num_atoms=structure_info["num_atoms"],
            lattice_parameters=structure_info.get("lattice_parameters"),
            atoms=structure_info["atoms"],
            properties=structure_info.get("properties")
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Structure analysis failed: {str(e)}"
        )


@router.post("/{file_id}/convert", response_model=ConversionResponse)
async def convert_structure(
    file_id: str,
    request: ConversionRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """構造ファイルを別の形式に変換"""
    try:
        supabase = get_supabase_client()
        
        # ソースファイル情報を取得
        response = supabase.table("qe_files").select("*").eq("id", file_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Source file not found"
            )
        
        source_file = response.data[0]
        
        # ファイル内容を取得
        storage_response = supabase.storage.from_("qe-files").download(source_file["file_path"])
        
        if storage_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to download source file: {storage_response.error.message}"
            )
        
        # 変換実行
        conversion_result = await structure_processor.convert_structure(
            storage_response.data,
            source_file["filename"],
            request.target_format,
            request.options or {}
        )
        
        # 変換後ファイルをアップロード
        converted_filename = f"converted_{source_file['filename']}.{request.target_format}"
        converted_path = f"{user['id']}/structure/{converted_filename}"
        
        upload_response = supabase.storage.from_("qe-files").upload(
            path=converted_path,
            file=conversion_result["content"],
            file_options={"content-type": "text/plain"}
        )
        
        if upload_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to upload converted file: {upload_response.error.message}"
            )
        
        # 変換後ファイルをデータベースに記録
        import hashlib
        content_hash = hashlib.sha256(conversion_result["content"]).hexdigest()
        
        db_response = supabase.table("qe_files").insert({
            "user_id": user["id"],
            "filename": converted_filename,
            "file_type": "STRUCTURE",
            "file_path": converted_path,
            "content_hash": content_hash,
            "metadata": conversion_result.get("metadata", {}),
            "file_size": len(conversion_result["content"])
        }).execute()
        
        if db_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {db_response.error.message}"
            )
        
        target_file = db_response.data[0]
        
        return ConversionResponse(
            conversion_id=f"{file_id}_{target_file['id']}",
            source_file_id=file_id,
            target_file_id=target_file["id"],
            source_format=source_file["filename"].split('.')[-1],
            target_format=request.target_format,
            status="COMPLETED",
            converted_at=datetime.now()
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Conversion failed: {str(e)}"
        )


@router.get("/{file_id}/visualization")
async def get_visualization_data(
    file_id: str,
    format: str = "json",  # json, pdb, xyz
    user: Dict[str, Any] = Depends(get_current_user)
):
    """可視化用データを取得"""
    try:
        supabase = get_supabase_client()
        
        # ファイル情報を取得
        response = supabase.table("qe_files").select("*").eq("id", file_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        file_record = response.data[0]
        
        # ファイル内容を取得
        storage_response = supabase.storage.from_("qe-files").download(file_record["file_path"])
        
        if storage_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to download file: {storage_response.error.message}"
            )
        
        # 可視化データ生成
        visualization_data = await structure_processor.generate_visualization_data(
            storage_response.data,
            file_record["filename"],
            format
        )
        
        return {
            "file_id": file_id,
            "format": format,
            "data": visualization_data,
            "metadata": {
                "filename": file_record["filename"],
                "file_type": file_record["file_type"]
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Visualization data generation failed: {str(e)}"
        )


@router.get("/{file_id}/properties")
async def get_structure_properties(
    file_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """構造の物性情報を取得"""
    try:
        supabase = get_supabase_client()
        
        # ファイル情報を取得
        response = supabase.table("qe_files").select("*").eq("id", file_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        file_record = response.data[0]
        
        # ファイル内容を取得
        storage_response = supabase.storage.from_("qe-files").download(file_record["file_path"])
        
        if storage_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to download file: {storage_response.error.message}"
            )
        
        # 物性計算
        properties = await structure_processor.calculate_properties(
            storage_response.data,
            file_record["filename"]
        )
        
        return {
            "file_id": file_id,
            "properties": properties,
            "calculated_at": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Properties calculation failed: {str(e)}"
        )


from datetime import datetime