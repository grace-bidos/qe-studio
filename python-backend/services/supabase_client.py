"""
Supabaseクライアント管理
Python バックエンド用のSupabaseクライアントを提供
"""

import os
from supabase import create_client, Client
from typing import Optional
import logging

logger = logging.getLogger(__name__)

# グローバルクライアントインスタンス
_supabase_client: Optional[Client] = None


def get_supabase_client() -> Client:
    """
    Supabaseクライアントのシングルトンインスタンスを取得
    
    Returns:
        Client: Supabaseクライアント
        
    Raises:
        ValueError: 環境変数が設定されていない場合
        Exception: クライアントの初期化に失敗した場合
    """
    global _supabase_client
    
    if _supabase_client is None:
        # 環境変数から設定を取得
        supabase_url = os.getenv("SUPABASE_URL")
        supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
        
        if not supabase_url:
            raise ValueError("SUPABASE_URL environment variable is required")
        
        if not supabase_key:
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY environment variable is required")
        
        try:
            # Supabaseクライアントを初期化
            _supabase_client = create_client(supabase_url, supabase_key)
            logger.info("Supabase client initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Supabase client: {e}")
            raise Exception(f"Supabase client initialization failed: {str(e)}")
    
    return _supabase_client


def get_admin_client() -> Client:
    """
    管理者権限のSupabaseクライアントを取得
    
    Returns:
        Client: 管理者権限のSupabaseクライアント
        
    Raises:
        ValueError: 環境変数が設定されていない場合
    """
    supabase_url = os.getenv("SUPABASE_URL")
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    
    if not supabase_url:
        raise ValueError("SUPABASE_URL environment variable is required")
    
    if not service_role_key:
        raise ValueError("SUPABASE_SERVICE_ROLE_KEY environment variable is required for admin client")
    
    return create_client(supabase_url, service_role_key)


def test_connection() -> bool:
    """
    Supabase接続をテスト
    
    Returns:
        bool: 接続が成功した場合True
    """
    try:
        client = get_supabase_client()
        
        # 簡単なクエリでテスト
        response = client.table("qe_files").select("id").limit(1).execute()
        
        if response.error:
            logger.error(f"Supabase connection test failed: {response.error.message}")
            return False
        
        logger.info("Supabase connection test successful")
        return True
        
    except Exception as e:
        logger.error(f"Supabase connection test failed: {e}")
        return False


def reset_client():
    """
    クライアントをリセット（テスト用）
    """
    global _supabase_client
    _supabase_client = None