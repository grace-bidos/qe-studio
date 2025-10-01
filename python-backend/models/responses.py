"""
レスポンスモデル定義
API レスポンスの型安全性を確保するためのPydanticモデル
"""

from pydantic import BaseModel, Field
from typing import Optional, Dict, List, Any, Union
from datetime import datetime
from enum import Enum


class StatusEnum(str, Enum):
    """ステータス列挙型"""
    HEALTHY = "healthy"
    UNHEALTHY = "unhealthy"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class HealthResponse(BaseModel):
    """ヘルスチェックレスポンス"""
    status: StatusEnum
    message: str
    version: str
    dependencies: Optional[Dict[str, str]] = None
    timestamp: datetime = Field(default_factory=datetime.now)


class FileUploadResponse(BaseModel):
    """ファイルアップロードレスポンス"""
    file_id: str
    filename: str
    file_type: str
    file_path: str
    content_hash: str
    file_size: int
    upload_date: datetime
    metadata: Optional[Dict[str, Any]] = None


class FileProcessingResponse(BaseModel):
    """ファイル処理レスポンス"""
    file_id: str
    status: StatusEnum
    processing_time: Optional[float] = None
    results: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None


class StructureResponse(BaseModel):
    """分子構造レスポンス"""
    structure_id: str
    formula: str
    num_atoms: int
    lattice_parameters: Optional[Dict[str, float]] = None
    atoms: List[Dict[str, Any]]
    properties: Optional[Dict[str, Any]] = None


class QEInputResponse(BaseModel):
    """QE入力ファイル解析レスポンス"""
    file_id: str
    calculation_type: str
    system_info: Dict[str, Any]
    k_points: Optional[Dict[str, Any]] = None
    atomic_positions: List[Dict[str, Any]]
    cell_parameters: Optional[List[List[float]]] = None
    parameters: Dict[str, Any]


class QEOutputResponse(BaseModel):
    """QE出力ファイル解析レスポンス"""
    file_id: str
    calculation_completed: bool
    total_energy: Optional[float] = None
    forces: Optional[List[List[float]]] = None
    stress: Optional[List[List[float]]] = None
    convergence_info: Optional[Dict[str, Any]] = None
    warnings: List[str] = []
    errors: List[str] = []


class CalculationRequest(BaseModel):
    """計算リクエスト"""
    input_file_id: str
    calculation_type: str
    parameters: Optional[Dict[str, Any]] = None


class CalculationResponse(BaseModel):
    """計算レスポンス"""
    calculation_id: str
    status: StatusEnum
    input_file_id: str
    output_file_id: Optional[str] = None
    calculation_type: str
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    results: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None


class ConversionRequest(BaseModel):
    """ファイル変換リクエスト"""
    source_file_id: str
    target_format: str
    options: Optional[Dict[str, Any]] = None


class ConversionResponse(BaseModel):
    """ファイル変換レスポンス"""
    conversion_id: str
    source_file_id: str
    target_file_id: str
    source_format: str
    target_format: str
    status: StatusEnum
    converted_at: datetime


class ErrorResponse(BaseModel):
    """エラーレスポンス"""
    error: str
    message: str
    details: Optional[Dict[str, Any]] = None
    timestamp: datetime = Field(default_factory=datetime.now)


class BatchProcessingRequest(BaseModel):
    """バッチ処理リクエスト"""
    file_ids: List[str]
    operation: str
    parameters: Optional[Dict[str, Any]] = None


class BatchProcessingResponse(BaseModel):
    """バッチ処理レスポンス"""
    batch_id: str
    file_count: int
    status: StatusEnum
    processed_files: List[str] = []
    failed_files: List[Dict[str, Any]] = []
    start_time: datetime
    completion_time: Optional[datetime] = None


class ValidationResponse(BaseModel):
    """ファイル検証レスポンス"""
    file_id: str
    is_valid: bool
    file_format: str
    validation_errors: List[str] = []
    validation_warnings: List[str] = []
    suggestions: List[str] = []


class ZPEAtom(BaseModel):
    """ZPEプレビュー用の原子情報"""

    index: int
    element: str
    position: List[float]
    fixed: bool


class ZPEPreviewResponse(BaseModel):
    """ZPE振動解析プレビューのレスポンス"""

    file_id: str
    filename: str
    formula: str
    natoms: int
    atoms: List[ZPEAtom]
    system_params: Dict[str, Any]
    electrons_params: Dict[str, Any]
    kpoints: Optional[Dict[str, Any]] = None
    cell_parameters: Optional[List[List[float]]] = None
    warnings: List[str] = []
