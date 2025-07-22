# 設計文書

## 概要

この設計文書は、T3スタック（Next.js + tRPC）をベースとしたQuantum Espressoユーティリティツールに、Python科学計算エコシステム（ASE、pymatgen、AiiDA）との統合を実現するハイブリッドアーキテクチャの詳細設計を定義します。

## アーキテクチャ

### システム全体構成

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Next.js        │    │   FastAPI       │
│   (React)       │◄──►│   Backend        │◄──►│   Service       │
│                 │    │   (tRPC + API)   │    │   (計算専用)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   NGL/Molstar   │    │   Prisma ORM     │    │   ASE/pymatgen  │
│   (分子表示)    │    │   + Supabase DB  │    │   + AiiDA       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │  Supabase        │
                       │  Storage + Auth  │
                       └──────────────────┘
```

### 責任分離

#### **Frontend (Next.js React)**
- UI表示とユーザーインタラクション
- 分子ビューワー（NGL/Molstar）の管理
- tRPCクライアントによるAPI呼び出し
- **データ処理は一切行わない**

#### **Next.js Backend (tRPC + API Routes)**
- メインのAPIレイヤー
- 認証・認可（Supabase Auth）
- データ永続化（Prisma + Supabase）
- FastAPIマイクロサービスの呼び出し
- ファイルメタデータ管理

#### **FastAPI Microservice**
- 科学計算処理専用（ASE、pymatgen、AiiDA）
- Quantum Espressoファイルの解析・変換
- ステートレス設計（データベース操作なし）
- 計算結果のみを返却

## コンポーネント設計

### 1. 認証・認可システム

#### Supabase Auth統合
```typescript
// Next.js側の認証設定
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// JWT検証ミドルウェア
export const authMiddleware = async (req: NextRequest) => {
  const token = req.headers.get('authorization')?.replace('Bearer ', '')
  const { data: user } = await supabase.auth.getUser(token)
  return user
}
```

#### FastAPI JWT検証
```python
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer
import jwt
import httpx
from functools import lru_cache
import os

security = HTTPBearer()

@lru_cache(maxsize=1)
async def get_supabase_public_key():
    """Supabaseの公開鍵を取得してキャッシュ"""
    supabase_url = os.getenv("SUPABASE_URL")
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{supabase_url}/auth/v1/jwks")
        response.raise_for_status()
        jwks = response.json()
        # JWKSから公開鍵を抽出
        return jwks["keys"][0]

async def verify_supabase_token(token: str = Depends(security)):
    try:
        # 公開鍵取得
        public_key = await get_supabase_public_key()
        
        # JWT署名検証
        payload = jwt.decode(
            token.credentials,
            key=public_key,
            algorithms=["RS256"],
            audience="authenticated",
            issuer=os.getenv("SUPABASE_URL")
        )
        return payload
    except jwt.InvalidTokenError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Token verification failed: {str(e)}")
```

### 2. ファイル処理システム

#### ファイル処理フロー
```
1. Frontend → Next.js: ファイルアップロード要求
2. Next.js → Supabase Storage: ファイル直接アップロード
3. Next.js → FastAPI: 署名付きURL + 処理要求
4. FastAPI → Supabase Storage: 署名付きURLでファイル取得
5. FastAPI: ASE/pymatgen処理実行
6. FastAPI → Supabase Storage: 結果ファイル直接アップロード
7. FastAPI → Next.js: 結果ファイルID/URL返却
8. Next.js → Prisma: メタデータ保存
9. Next.js → Frontend: 処理完了通知
```

#### Next.js ファイル管理
```typescript
// tRPC エンドポイント
export const quantumRouter = createTRPCRouter({
  processQEFile: protectedProcedure
    .input(z.object({ 
      fileId: z.string(),
      operation: z.enum(['parse', 'convert', 'analyze'])
    }))
    .mutation(async ({ input, ctx }) => {
      // 1. 署名付きURL生成
      const { data: signedUrl } = await supabase.storage
        .from('quantum-files')
        .createSignedUrl(input.fileId, 3600) // 1時間有効

      // 2. FastAPI呼び出し
      const response = await fetch(`${FASTAPI_URL}/process-qe`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ctx.session.supabaseAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fileUrl: signedUrl.signedUrl,
          operation: input.operation
        })
      })

      const result = await response.json()

      // 3. メタデータ保存
      const calculation = await ctx.db.calculation.create({
        data: {
          userId: ctx.session.user.id,
          inputFileId: input.fileId,
          outputFileId: result.outputFileId,
          operation: input.operation,
          status: 'completed',
          result: result.data
        }
      })

      return calculation
    })
})
```

#### FastAPI 処理エンドポイント
```python
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel
import httpx
from ase import io
from pymatgen.core import Structure
from io import StringIO, BytesIO
import os

app = FastAPI()

class ProcessRequest(BaseModel):
    fileUrl: str
    operation: str

@app.post("/process-qe")
async def process_quantum_espresso(
    request: ProcessRequest,
    user: dict = Depends(verify_supabase_token)
):
    try:
        # 1. ファイルダウンロード
        async with httpx.AsyncClient() as client:
            response = await client.get(request.fileUrl)
            response.raise_for_status()
            file_content = response.text

        # 2. メモリ上でASE/pymatgen処理
        if request.operation == 'parse':
            # StringIOを使用してメモリ上で処理
            file_obj = StringIO(file_content)
            atoms = io.read(file_obj, format='espresso-in')
            result_data = {
                'atoms_count': len(atoms),
                'formula': atoms.get_chemical_formula(),
                'positions': atoms.positions.tolist(),
                'cell': atoms.cell.tolist() if atoms.cell is not None else None
            }
            
        elif request.operation == 'convert':
            # メモリ上で変換処理
            file_obj = StringIO(file_content)
            atoms = io.read(file_obj, format='espresso-in')
            
            # XYZ形式に変換（メモリ上）
            output_buffer = StringIO()
            io.write(output_buffer, atoms, format='xyz')
            output_content = output_buffer.getvalue()
            
            # Supabase Storageにアップロード
            output_file_id = await upload_to_supabase_storage(
                output_content, 
                f"{user['sub']}/converted_{request.operation}.xyz",
                'text/plain'
            )
            result_data = {
                'outputFileId': output_file_id,
                'format': 'xyz',
                'atoms_count': len(atoms)
            }
            
        elif request.operation == 'analyze':
            # pymatgenを使用した解析
            file_obj = StringIO(file_content)
            atoms = io.read(file_obj, format='espresso-in')
            
            # pymatgenのStructureに変換
            structure = Structure(
                lattice=atoms.cell,
                species=[atom.symbol for atom in atoms],
                coords=atoms.get_scaled_positions()
            )
            
            result_data = {
                'space_group': structure.get_space_group_info()[1],
                'density': structure.density,
                'volume': structure.volume,
                'formula': structure.composition.reduced_formula
            }

        return {
            'status': 'success',
            'data': result_data,
            'outputFileId': result_data.get('outputFileId')
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def upload_to_supabase_storage(
    content: str, 
    file_path: str, 
    content_type: str = 'text/plain'
) -> str:
    """Supabase Storageにファイルをアップロード（メモリから直接）"""
    supabase_url = os.getenv("SUPABASE_URL")
    service_key = os.getenv("SUPABASE_SERVICE_KEY")
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{supabase_url}/storage/v1/object/quantum-files/{file_path}",
            headers={
                "Authorization": f"Bearer {service_key}",
                "Content-Type": content_type
            },
            content=content.encode('utf-8')
        )
        response.raise_for_status()
        
        return file_path  # ファイルパスをIDとして返却
```

### 3. データモデル設計

#### Prisma スキーマ拡張
```prisma
// 既存のユーザーモデルに追加
model User {
  id            String        @id @default(cuid())
  email         String        @unique
  name          String?
  calculations  Calculation[]
  files         QEFile[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
}

model QEFile {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  filename    String
  storageId   String   // Supabase Storage ID
  fileType    String   // 'input' | 'output' | 'converted'
  format      String   // 'espresso-in' | 'espresso-out' | 'xyz' | 'cif'
  size        Int
  uploadedAt  DateTime @default(now())
  
  inputCalculations  Calculation[] @relation("InputFile")
  outputCalculations Calculation[] @relation("OutputFile")
}

model Calculation {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id])
  inputFileId  String
  inputFile    QEFile   @relation("InputFile", fields: [inputFileId], references: [id])
  outputFileId String?
  outputFile   QEFile?  @relation("OutputFile", fields: [outputFileId], references: [id])
  operation    String   // 'parse' | 'convert' | 'analyze'
  status       String   // 'pending' | 'processing' | 'completed' | 'failed'
  result       Json?    // 計算結果データ
  error        String?  // エラーメッセージ
  createdAt    DateTime @default(now())
  completedAt  DateTime?
}
```

### 4. エラーハンドリング

#### Next.js エラーハンドリング
```typescript
// tRPC エラーハンドリング
const processWithRetry = async (operation: () => Promise<any>, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation()
    } catch (error) {
      if (i === maxRetries - 1) throw error
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
    }
  }
}

export const quantumRouter = createTRPCRouter({
  processQEFile: protectedProcedure
    .mutation(async ({ input, ctx }) => {
      return await processWithRetry(async () => {
        const response = await fetch(`${FASTAPI_URL}/process-qe`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${ctx.session.supabaseAccessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(input),
          signal: AbortSignal.timeout(30000) // 30秒タイムアウト
        })

        if (!response.ok) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `FastAPI error: ${response.statusText}`
          })
        }

        return await response.json()
      })
    })
})
```

#### FastAPI エラーハンドリング
```python
from fastapi import HTTPException
import logging

logger = logging.getLogger(__name__)

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

@app.post("/process-qe")
async def process_quantum_espresso(request: ProcessRequest, user: dict = Depends(verify_supabase_token)):
    try:
        # 処理ロジック
        pass
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="File not found")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid file format: {str(e)}")
    except Exception as e:
        logger.error(f"Processing error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Processing failed")
```

## テスト戦略

### 1. ユニットテスト

#### Next.js テスト
```typescript
// __tests__/quantum.test.ts
import { createTRPCMsw } from 'msw-trpc'
import { quantumRouter } from '../src/server/api/routers/quantum'

describe('Quantum Router', () => {
  it('should process QE file successfully', async () => {
    // モックFastAPI応答
    const mockResponse = {
      status: 'success',
      data: { atoms_count: 10 },
      outputFileId: 'test-output-id'
    }

    // テスト実行
    const result = await quantumRouter
      .createCaller(mockContext)
      .processQEFile({ fileId: 'test-file-id', operation: 'parse' })

    expect(result.status).toBe('completed')
  })
})
```

#### FastAPI テスト
```python
# tests/test_quantum.py
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, mock_open

def test_process_qe_file():
    with patch('httpx.AsyncClient.get') as mock_get:
        mock_get.return_value.text = "mock QE file content"
        mock_get.return_value.raise_for_status = lambda: None
        
        response = client.post(
            "/process-qe",
            json={"fileUrl": "http://test.com/file", "operation": "parse"},
            headers={"Authorization": "Bearer test-token"}
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "success"
```

### 2. 統合テスト

#### End-to-End テスト
```typescript
// e2e/quantum-workflow.spec.ts
import { test, expect } from '@playwright/test'

test('complete quantum file processing workflow', async ({ page }) => {
  // 1. ログイン
  await page.goto('/login')
  await page.fill('[data-testid=email]', 'test@example.com')
  await page.fill('[data-testid=password]', 'password')
  await page.click('[data-testid=login-button]')

  // 2. ファイルアップロード
  await page.goto('/quantum')
  await page.setInputFiles('[data-testid=file-input]', 'test-files/sample.in')
  await page.click('[data-testid=upload-button]')

  // 3. 処理実行
  await page.click('[data-testid=process-button]')
  await expect(page.locator('[data-testid=status]')).toContainText('Processing')

  // 4. 結果確認
  await expect(page.locator('[data-testid=result]')).toBeVisible({ timeout: 30000 })
  await expect(page.locator('[data-testid=atoms-count]')).toContainText('10')
})
```

## デプロイメント設計

### 1. 開発環境
```yaml
# docker-compose.yml
version: '3.8'
services:
  nextjs:
    build: .
    ports:
      - "3000:3000"
    environment:
      - FASTAPI_URL=http://fastapi:8000
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
    depends_on:
      - fastapi

  fastapi:
    build: ./fastapi
    ports:
      - "8000:8000"
    environment:
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
```

### 2. 本番環境

#### Next.js (Vercel)
```javascript
// vercel.json
{
  "env": {
    "FASTAPI_URL": "https://your-fastapi.render.com",
    "SUPABASE_URL": "@supabase-url",
    "SUPABASE_ANON_KEY": "@supabase-anon-key"
  }
}
```

#### FastAPI (Render)
```dockerfile
# Dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## セキュリティ設計

### 1. JWT検証の詳細設計

#### 公開鍵キャッシュ戦略
```python
import asyncio
from datetime import datetime, timedelta

class JWKSCache:
    def __init__(self):
        self._cache = {}
        self._last_updated = None
        self._cache_duration = timedelta(hours=1)  # 1時間キャッシュ
    
    async def get_public_key(self):
        now = datetime.now()
        if (self._last_updated is None or 
            now - self._last_updated > self._cache_duration):
            await self._refresh_cache()
        return self._cache.get('public_key')
    
    async def _refresh_cache(self):
        supabase_url = os.getenv("SUPABASE_URL")
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{supabase_url}/auth/v1/jwks")
            response.raise_for_status()
            jwks = response.json()
            
            # RS256公開鍵を抽出
            for key in jwks["keys"]:
                if key["alg"] == "RS256":
                    self._cache['public_key'] = jwt.algorithms.RSAAlgorithm.from_jwk(key)
                    self._last_updated = datetime.now()
                    break

jwks_cache = JWKSCache()

async def verify_supabase_token(token: str = Depends(security)):
    try:
        public_key = await jwks_cache.get_public_key()
        if not public_key:
            raise HTTPException(status_code=500, detail="Unable to verify token")
        
        payload = jwt.decode(
            token.credentials,
            key=public_key,
            algorithms=["RS256"],
            audience="authenticated",
            issuer=os.getenv("SUPABASE_URL"),
            options={
                "verify_exp": True,
                "verify_aud": True,
                "verify_iss": True
            }
        )
        
        # 追加のセキュリティチェック
        if payload.get('aud') != 'authenticated':
            raise HTTPException(status_code=401, detail="Invalid audience")
            
        return payload
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidAudienceError:
        raise HTTPException(status_code=401, detail="Invalid audience")
    except jwt.InvalidIssuerError:
        raise HTTPException(status_code=401, detail="Invalid issuer")
    except jwt.InvalidTokenError as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")
```

### 2. ファイル処理セキュリティ

#### ファイルサイズ・形式検証
```python
from fastapi import UploadFile, File
import magic

MAX_FILE_SIZE = 1024 * 1024  # 1MB
ALLOWED_MIME_TYPES = ['text/plain', 'application/octet-stream']

async def validate_file_security(content: str, file_url: str):
    """ファイルのセキュリティ検証"""
    # サイズチェック
    if len(content.encode('utf-8')) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large")
    
    # 基本的な内容検証（Quantum Espressoファイルの特徴）
    if not any(keyword in content.lower() for keyword in 
               ['&control', '&system', 'atomic_positions', 'cell_parameters']):
        raise HTTPException(status_code=400, detail="Invalid Quantum Espresso file format")
    
    # 危険な文字列の検出
    dangerous_patterns = ['<script', '<?php', '#!/bin/', 'import os', 'subprocess']
    if any(pattern in content.lower() for pattern in dangerous_patterns):
        raise HTTPException(status_code=400, detail="Potentially dangerous file content")

@app.post("/process-qe")
async def process_quantum_espresso(
    request: ProcessRequest,
    user: dict = Depends(verify_supabase_token)
):
    try:
        # ファイルダウンロード
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(request.fileUrl)
            response.raise_for_status()
            file_content = response.text

        # セキュリティ検証
        await validate_file_security(file_content, request.fileUrl)
        
        # 処理続行...
```

## 監視・ログ設計

### 1. 構造化ログ
```python
# FastAPI ログ設定
import structlog

logger = structlog.get_logger()

@app.post("/process-qe")
async def process_quantum_espresso(request: ProcessRequest, user: dict = Depends(verify_supabase_token)):
    logger.info(
        "Processing started",
        user_id=user['sub'],
        operation=request.operation,
        file_url=request.fileUrl[:50] + "..."  # URLの一部のみログ
    )
    
    try:
        # 処理
        result = await process_file(request)
        
        logger.info(
            "Processing completed",
            user_id=user['sub'],
            operation=request.operation,
            processing_time=time.time() - start_time
        )
        
        return result
    except Exception as e:
        logger.error(
            "Processing failed",
            user_id=user['sub'],
            operation=request.operation,
            error=str(e)
        )
        raise
```

### 2. メトリクス収集
```typescript
// Next.js メトリクス
export const quantumRouter = createTRPCRouter({
  processQEFile: protectedProcedure
    .mutation(async ({ input, ctx }) => {
      const startTime = Date.now()
      
      try {
        const result = await processFile(input)
        
        // 成功メトリクス
        await logMetric('quantum.processing.success', {
          operation: input.operation,
          duration: Date.now() - startTime
        })
        
        return result
      } catch (error) {
        // エラーメトリクス
        await logMetric('quantum.processing.error', {
          operation: input.operation,
          error: error.message
        })
        throw error
      }
    })
})
```

この設計により、拡張可能で保守性の高いハイブリッドアーキテクチャが実現されます。