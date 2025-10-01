"""
計算管理ルーター
Quantum Espresso計算の実行と管理
"""

from fastapi import APIRouter, HTTPException, Depends, status
from typing import Dict, Any, Optional, List
from datetime import datetime

from auth.middleware import get_current_user
from models.responses import (
    CalculationRequest,
    CalculationResponse,
    QEInputResponse,
    QEOutputResponse
)
from services.qe_calculator import QECalculator
from services.supabase_client import get_supabase_client

router = APIRouter()
qe_calculator = QECalculator()


@router.post("/start", response_model=CalculationResponse)
async def start_calculation(
    request: CalculationRequest,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    計算を開始
    
    Args:
        request: 計算リクエスト
        user: 認証済みユーザー情報
        
    Returns:
        CalculationResponse: 計算開始結果
    """
    try:
        supabase = get_supabase_client()
        
        # 入力ファイルの存在確認
        file_response = supabase.table("qe_files").select("*").eq("id", request.input_file_id).eq("user_id", user["id"]).execute()
        
        if file_response.error or not file_response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Input file not found"
            )
        
        input_file = file_response.data[0]
        
        # 計算レコードを作成
        calc_response = supabase.table("calculations").insert({
            "user_id": user["id"],
            "input_file_id": request.input_file_id,
            "calculation_type": request.calculation_type.upper(),
            "status": "QUEUED",
            "parameters": request.parameters or {}
        }).execute()
        
        if calc_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to create calculation: {calc_response.error.message}"
            )
        
        calculation = calc_response.data[0]
        
        # バックグラウンドで計算を開始
        # 注意: 本番環境では適切なジョブキューを使用
        await qe_calculator.start_calculation_async(
            calculation["id"],
            input_file,
            request.parameters,
            calculation_type=request.calculation_type.upper(),
        )
        
        return CalculationResponse(
            calculation_id=calculation["id"],
            status="QUEUED",
            input_file_id=request.input_file_id,
            calculation_type=request.calculation_type,
            start_time=datetime.fromisoformat(calculation["created_at"])
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to start calculation: {str(e)}"
        )


@router.get("/list")
async def list_calculations(
    status_filter: Optional[str] = None,
    calculation_type: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """計算一覧を取得"""
    try:
        supabase = get_supabase_client()
        
        query = supabase.table("calculations").select("*").eq("user_id", user["id"])
        
        if status_filter:
            query = query.eq("status", status_filter.upper())
        
        if calculation_type:
            query = query.eq("calculation_type", calculation_type.upper())
        
        response = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
        
        if response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Database error: {response.error.message}"
            )
        
        return {"calculations": response.data, "total": len(response.data)}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to list calculations: {str(e)}"
        )


@router.get("/{calculation_id}", response_model=CalculationResponse)
async def get_calculation(
    calculation_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """計算の詳細を取得"""
    try:
        supabase = get_supabase_client()
        
        response = supabase.table("calculations").select("*").eq("id", calculation_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Calculation not found"
            )
        
        calc = response.data[0]
        
        return CalculationResponse(
            calculation_id=calc["id"],
            status=calc["status"],
            input_file_id=calc["input_file_id"],
            output_file_id=calc.get("output_file_id"),
            calculation_type=calc["calculation_type"],
            start_time=datetime.fromisoformat(calc["start_time"]) if calc["start_time"] else None,
            end_time=datetime.fromisoformat(calc["end_time"]) if calc["end_time"] else None,
            results=calc.get("results"),
            error_message=calc.get("error_message")
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get calculation: {str(e)}"
        )


@router.delete("/{calculation_id}")
async def cancel_calculation(
    calculation_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """計算をキャンセル"""
    try:
        supabase = get_supabase_client()
        
        # 計算の存在確認
        response = supabase.table("calculations").select("*").eq("id", calculation_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Calculation not found"
            )
        
        calc = response.data[0]
        
        if calc["status"] in ["COMPLETED", "FAILED"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel completed or failed calculation"
            )
        
        # 計算をキャンセル
        await qe_calculator.cancel_calculation(calculation_id)
        
        # ステータスを更新
        update_response = supabase.table("calculations").update({
            "status": "FAILED",
            "error_message": "Cancelled by user",
            "end_time": datetime.now().isoformat()
        }).eq("id", calculation_id).execute()
        
        if update_response.error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to update calculation status: {update_response.error.message}"
            )
        
        return {"message": "Calculation cancelled", "calculation_id": calculation_id}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to cancel calculation: {str(e)}"
        )


@router.get("/{calculation_id}/results")
async def get_calculation_results(
    calculation_id: str,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """計算結果の詳細を取得"""
    try:
        supabase = get_supabase_client()
        
        response = supabase.table("calculations").select("*").eq("id", calculation_id).eq("user_id", user["id"]).execute()
        
        if response.error or not response.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Calculation not found"
            )
        
        calc = response.data[0]
        
        if calc["status"] != "COMPLETED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Calculation not completed yet"
            )
        
        # 出力ファイルの処理結果を取得
        if calc["output_file_id"]:
            output_results = await qe_calculator.parse_output_file(calc["output_file_id"])
            return {
                "calculation_id": calculation_id,
                "results": calc.get("results", {}),
                "output_analysis": output_results
            }
        
        return {
            "calculation_id": calculation_id,
            "results": calc.get("results", {}),
            "message": "No output file available"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get calculation results: {str(e)}"
        )
