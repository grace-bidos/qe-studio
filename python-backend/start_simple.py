#!/usr/bin/env python3
"""
QE Studio 簡易計算サーバー起動スクリプト
"""

import uvicorn
import os
import sys

def main():
    # ポート設定
    port = int(os.getenv("PORT", "8001"))
    
    # 依存関係チェック
    try:
        import fastapi
        print(f"✓ FastAPI {fastapi.__version__} が見つかりました")
    except ImportError:
        print("❌ FastAPI がインストールされていません")
        print("pip install fastapi uvicorn でインストールしてください")
        sys.exit(1)
    
    # オプショナル依存関係チェック
    try:
        import ase
        print(f"✓ ASE {ase.__version__} が見つかりました (科学計算機能有効)")
    except ImportError:
        print("⚠️  ASE がインストールされていません (基本機能のみ利用可能)")
        print("pip install ase でインストールすると科学計算機能が有効になります")
    
    print(f"\n🚀 QE Studio Python API サーバーを開始します...")
    print(f"   URL: http://localhost:{port}")
    print(f"   ドキュメント: http://localhost:{port}/docs")
    print(f"   Ctrl+C で停止\n")
    
    # サーバー起動
    uvicorn.run(
        "simple_app:app",
        host="0.0.0.0",
        port=port,
        reload=True,  # 開発時の自動リロード
        log_level="info"
    )

if __name__ == "__main__":
    main()