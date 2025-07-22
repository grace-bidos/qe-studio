"""
ファイル管理ルーター
QEファイルのアップロード、処理、変換を担当
"""

from fastapi import APIRouter, HTTPException, Depends, File, UploadFile, status
from typing import List, Dict, Any, Optional
import hashlib
import os
from datetime import datetime

from auth.middleware import get_current_user
from models.responses import (
    FileUploadResponse,
    FileProcessingResponse,
    ValidationResponse,
    ConversionResponse,
    ErrorResponse
)
from services.file_processor import QEFileProcessor
from services.supabase_client import get_supabase_client

router = APIRouter()
file_processor = QEFileProcessor()


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    file_type: str = "input",  # input, output, structure
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    QEファイルをアップロード
    
    Args:
        file: アップロードファイル
        file_type: ファイルタイプ (input/output/structure)
        user: 認証済みユーザー情報
        
    Returns:
        FileUploadResponse: アップロード結果
    """
    try:
        # ファイルサイズチェック (100MB制限)
        if file.size and file.size > 100 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="File size exceeds 100MB limit"
            )
        
        # ファイル内容を読み込み
        content = await file.read()
        
        # ハッシュ値計算
        content_hash = hashlib.sha256(content).hexdigest()
        
        # ファイル拡張子チェック
        allowed_extensions = {'.in', '.inp', '.out', '.cif', '.xyz', '.xsf', '.dat', '.txt'}
        file_ext = os.path.splitext(file.filename)[1].lower()
        
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported file extension: {file_ext}"
            )
        
        # Supabaseクライアント取得
        supabase = get_supabase_client()
        
        # ファイルパス生成
        file_path = f"{user['id']}/{file_type}/{datetime.now().isoformat()}_{file.filename}"
        
        # Supabase Storageにアップロード
        storage_response = supabase.storage.from_("qe-files").upload(
            path=file_path,
            file=content,
            file_options={"content-type": file.content_type}
        )
        
        if storage_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to upload file: {storage_response.error.message}"
            )
        
        # メタデータ抽出
        metadata = await file_processor.extract_metadata(content, file.filename)
        
        # データベースに記録
        db_response = supabase.table("qe_files").insert({
            "user_id": user["id"],
            "filename": file.filename,
            "file_type": file_type.upper(),
            "file_path": file_path,
            "content_hash": content_hash,
            "metadata": metadata,
            "file_size": len(content)
        }).execute()
        
        if db_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {db_response.error.message}"
            )
        
        file_record = db_response.data[0]
        
        return FileUploadResponse(
            file_id=file_record["id"],
            filename=file.filename,
            file_type=file_type,
            file_path=file_path,
            content_hash=content_hash,
            file_size=len(content),
            upload_date=datetime.fromisoformat(file_record["upload_date"]),
            metadata=metadata
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )


@router.get("/list")
async def list_files(
    file_type: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """ユーザーのファイル一覧を取得"""
    try:
        supabase = get_supabase_client()
        
        query = supabase.table("qe_files").select("*").eq("user_id", user["id"])
        
        if file_type:
            query = query.eq("file_type", file_type.upper())
        
        response = query.order("upload_date", desc=True).range(offset, offset + limit - 1).execute()
        
        if response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {response.error.message}"
            )
        
        return {"files": response.data, "total": len(response.data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to list files: {str(e)}"
        )


@router.get("/{file_id}/validate", response_model=ValidationResponse)
async def validate_file(
    file_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """ファイルの検証を行う"""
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
        
        # ファイル検証
        validation_result = await file_processor.validate_file(
            storage_response.data,
            file_record["filename"],
            file_record["file_type"]
        )
        
        return ValidationResponse(
            file_id=file_id,
            is_valid=validation_result["is_valid"],
            file_format=validation_result["format"],
            validation_errors=validation_result.get("errors", []),
            validation_warnings=validation_result.get("warnings", []),
            suggestions=validation_result.get("suggestions", [])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Validation failed: {str(e)}"
        )


@router.delete("/{file_id}")
async def delete_file(
    file_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """ファイルを削除"""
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
        
        # Storageからファイル削除
        storage_response = supabase.storage.from_("qe-files").remove([file_record["file_path"]])
        
        if storage_response.error:
            # ストレージからの削除に失敗してもDBから削除する
            pass
        
        # データベースから削除
        db_response = supabase.table("qe_files").delete().eq("id", file_id).execute()
        
        if db_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to delete file record: {db_response.error.message}"
            )
        
        return {"message": "File deleted successfully", "file_id": file_id}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Deletion failed: {str(e)}"
        )