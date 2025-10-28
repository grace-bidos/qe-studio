"""
Supabase JWT認証ミドルウェア
Next.jsアプリケーションからのJWTトークンを検証
"""

import os
import jwt
from fastapi import HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Dict, Any, Optional
import requests
from functools import lru_cache
import logging

# ログ設定
logger = logging.getLogger(__name__)
security = HTTPBearer()


class SupabaseAuth:
    """Supabase認証クラス"""
    
    def __init__(self):
        self.supabase_url = os.getenv("SUPABASE_URL")
        self.supabase_jwt_secret = os.getenv("SUPABASE_JWT_SECRET")
        
        if not self.supabase_url:
            raise ValueError("SUPABASE_URL environment variable is required")
        
        # JWKSエンドポイント（公開鍵取得用）
        self.jwks_url = f"{self.supabase_url}/auth/v1/jwks"
    
    @lru_cache(maxsize=1)
    def get_jwks(self) -> Dict[str, Any]:
        """JWKSを取得（キャッシュ付き）"""
        try:
            response = requests.get(self.jwks_url, timeout=10)
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"Failed to fetch JWKS: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication service unavailable"
            )
    
    def get_public_key(self, kid: str) -> Optional[str]:
        """指定されたkidに対応する公開鍵を取得"""
        jwks = self.get_jwks()
        
        for key in jwks.get("keys", []):
            if key.get("kid") == kid:
                # JWK形式から公開鍵を生成
                try:
                    from cryptography.hazmat.primitives import serialization
                    from cryptography.hazmat.primitives.asymmetric import rsa
                    import base64
                    
                    # RSA公開鍵の復元
                    n = int.from_bytes(
                        base64.urlsafe_b64decode(key["n"] + "=="), 
                        byteorder="big"
                    )
                    e = int.from_bytes(
                        base64.urlsafe_b64decode(key["e"] + "=="), 
                        byteorder="big"
                    )
                    
                    public_key = rsa.RSAPublicNumbers(e, n).public_key()
                    pem = public_key.serialize(
                        encoding=serialization.Encoding.PEM,
                        format=serialization.PublicFormat.SubjectPublicKeyInfo
                    )
                    return pem.decode('utf-8')
                    
                except Exception as e:
                    logger.error(f"Failed to construct public key: {e}")
                    return None
        
        return None
    
    def verify_jwt(self, token: str) -> Dict[str, Any]:
        """JWTトークンを検証"""
        try:
            # ヘッダーをデコードしてkidを取得
            header = jwt.get_unverified_header(token)
            kid = header.get("kid")
            
            if not kid:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token: missing kid"
                )
            
            # 公開鍵を取得
            public_key = self.get_public_key(kid)
            if not public_key:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token: unknown kid"
                )
            
            # JWTトークンを検証
            payload = jwt.decode(
                token,
                public_key,
                algorithms=["RS256"],
                audience="authenticated",
                issuer=f"{self.supabase_url}/auth/v1"
            )
            
            return payload
            
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired"
            )
        except jwt.InvalidTokenError as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token: {str(e)}"
            )
        except Exception as e:
            logger.error(f"JWT verification failed: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token verification failed"
            )


# グローバルインスタンス
supabase_auth = SupabaseAuth()


async def verify_supabase_jwt(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict[str, Any]:
    """
    Supabase JWTトークンを検証する依存関数
    
    Args:
        credentials: HTTP Bearer認証情報
        
    Returns:
        Dict[str, Any]: デコードされたJWTペイロード
        
    Raises:
        HTTPException: 認証失敗時
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required"
        )
    
    return supabase_auth.verify_jwt(credentials.credentials)


async def get_current_user(
    payload: Dict[str, Any] = Depends(verify_supabase_jwt)
) -> Dict[str, Any]:
    """
    現在のユーザー情報を取得
    
    Args:
        payload: JWT ペイロード
        
    Returns:
        Dict[str, Any]: ユーザー情報
    """
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing user ID"
        )
    
    return {
        "id": user_id,
        "email": payload.get("email"),
        "role": payload.get("role", "authenticated"),
        "aud": payload.get("aud"),
        "exp": payload.get("exp"),
        "iat": payload.get("iat"),
    }


async def require_admin(
    user: Dict[str, Any] = Depends(get_current_user)
) -> Dict[str, Any]:
    """
    管理者権限が必要な場合の依存関数
    
    Args:
        user: ユーザー情報
        
    Returns:
        Dict[str, Any]: 管理者ユーザー情報
        
    Raises:
        HTTPException: 権限不足時
    """
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    
    return user