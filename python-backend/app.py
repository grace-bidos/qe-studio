"""
QE Studio Python Backend
FastAPI サーバー for Quantum Espresso ファイル処理

主な機能:
- QEファイルの解析と変換
- 分子構造の処理
- Supabase認証統合
- ファイルアップロード/ダウンロード
"""

from fastapi import FastAPI, HTTPException, Depends, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import uvicorn
import os
from contextlib import asynccontextmanager

from auth.middleware import verify_supabase_jwt
from routers import files, calculations, structures, supercell
from models.responses import HealthResponse

security = HTTPBearer()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """アプリケーションのライフサイクル管理"""
    # 起動時
    print("🚀 Starting QE Studio Python Backend...")
    print("🔬 Quantum Espresso processing service initialized")
    
    yield
    
    # 終了時
    print("📤 QE Studio Python Backend shutting down...")


# FastAPIアプリケーションの初期化
app = FastAPI(
    title="QE Studio Python Backend",
    description="Quantum Espresso ファイル処理のためのPython API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://*.vercel.app"],  # Next.jsアプリのURL
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Trusted Host設定
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["localhost", "*.vercel.app", "*.render.com"]
)

# ルーターの登録
app.include_router(files.router, prefix="/api/files", tags=["files"])
app.include_router(calculations.router, prefix="/api/calculations", tags=["calculations"])
app.include_router(structures.router, prefix="/api/structures", tags=["structures"])
app.include_router(supercell.router, prefix="/api/supercell", tags=["supercell"])


@app.get("/", response_model=HealthResponse)
async def root():
    """ヘルスチェックエンドポイント"""
    return HealthResponse(
        status="healthy",
        message="QE Studio Python Backend is running",
        version="1.0.0"
    )


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """詳細なヘルスチェック"""
    try:
        # 依存関係の確認
        import ase
        import pymatgen
        import supabase
        
        return HealthResponse(
            status="healthy",
            message="All dependencies are available",
            version="1.0.0",
            dependencies={
                "ase": ase.__version__,
                "pymatgen": pymatgen.__version__,
                "supabase": "available"
            }
        )
    except ImportError as e:
        raise HTTPException(
            status_code=503,
            detail=f"Dependency missing: {str(e)}"
        )


@app.get("/protected", dependencies=[Depends(verify_supabase_jwt)])
async def protected_endpoint():
    """認証が必要なテストエンドポイント"""
    return {"message": "This is a protected endpoint"}


if __name__ == "__main__":
    # 開発モードでの実行
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=int(os.getenv("PORT", "8000")),
        reload=True,
        log_level="info"
    )
