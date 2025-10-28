#!/bin/bash

# QE Studio Development Server Stop Script
# 起動中の開発サーバーを停止

set -e

# スクリプトの配置場所からプロジェクトルートを解決
SCRIPT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${REPO_ROOT}"

# カラー出力用の定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}"
echo "╔══════════════════════════════════════╗"
echo "║      QE Studio Dev Server Stop       ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# プロジェクトルートディレクトリの確認
if [[ ! -f "package.json" ]]; then
    echo -e "${RED}Error: このスクリプトはプロジェクトルート（package.jsonがあるディレクトリ）で実行してください${NC}"
    exit 1
fi

# PIDファイルから停止
stopped_count=0

if [[ -f ".python-backend.pid" ]]; then
    PYTHON_PID=$(cat .python-backend.pid)
    if kill -0 $PYTHON_PID 2>/dev/null; then
        echo -e "${YELLOW}Pythonバックエンドサーバーを停止中... (PID: $PYTHON_PID)${NC}"
        kill $PYTHON_PID
        ((stopped_count++))
    fi
    rm -f .python-backend.pid
fi

if [[ -f ".nextjs-frontend.pid" ]]; then
    NEXTJS_PID=$(cat .nextjs-frontend.pid)
    if kill -0 $NEXTJS_PID 2>/dev/null; then
        echo -e "${YELLOW}Next.jsフロントエンドサーバーを停止中... (PID: $NEXTJS_PID)${NC}"
        kill $NEXTJS_PID
        ((stopped_count++))
    fi
    rm -f .nextjs-frontend.pid
fi

# プロセス名での強制停止
echo -e "${YELLOW}残存プロセスをクリーンアップ中...${NC}"
pkill -f "simple_app.py" 2>/dev/null && ((stopped_count++)) || true
pkill -f "next dev" 2>/dev/null && ((stopped_count++)) || true

# 結果表示
if [[ $stopped_count -gt 0 ]]; then
    echo -e "${GREEN}"
    echo "╔══════════════════════════════════════╗"
    echo "║        🛑 停止完了！ 🛑               ║"
    echo "╚══════════════════════════════════════╝"
    echo -e "${NC}"
    echo -e "${GREEN}$stopped_count 個のサーバープロセスを停止しました${NC}"
else
    echo -e "${YELLOW}停止対象のサーバーが見つかりませんでした${NC}"
fi

# ポートの確認
echo -e "${BLUE}"
echo "📍 ポート使用状況:"
echo -e "${NC}"
if netstat -tlnp 2>/dev/null | grep -q ":3000\|:3002\|:8001"; then
    netstat -tlnp 2>/dev/null | grep ":3000\|:3002\|:8001" | while read line; do
        echo -e "${YELLOW}   $line${NC}"
    done
else
    echo -e "${GREEN}   すべての開発ポート（3000, 3002, 8001）が解放されました${NC}"
fi
