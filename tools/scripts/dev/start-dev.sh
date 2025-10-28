#!/bin/bash

# QE Studio Development Server Startup Script
# Pythonバックエンド + Next.jsフロントエンドを同時起動

set -e

# スクリプトの配置場所からプロジェクトルートを解決
SCRIPT_DIR="$(cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
cd "${REPO_ROOT}"

# カラー出力用の定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ログ保存ディレクトリの定義
LOG_ROOT="${REPO_ROOT}/var/logs"
FRONTEND_LOG_DIR="${LOG_ROOT}/frontend"
BACKEND_LOG_DIR="${LOG_ROOT}/backend"

# ロゴ表示
echo -e "${BLUE}"
echo "╔══════════════════════════════════════╗"
echo "║          QE Studio Dev Server        ║"
echo "║     Python Backend + Next.js         ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# プロジェクトルートディレクトリの確認
if [[ ! -f "package.json" ]]; then
    echo -e "${RED}Error: このスクリプトはプロジェクトルート（package.jsonがあるディレクトリ）で実行してください${NC}"
    exit 1
fi

# 既存のプロセスをクリーンアップ
echo -e "${YELLOW}既存の開発サーバーをクリーンアップ中...${NC}"
pkill -f "simple_app.py" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
sleep 2

# Python仮想環境の確認
PY_VENV_PATH=""
if [[ -d "apps/python-api/.venv" ]]; then
    PY_VENV_PATH=".venv"
elif [[ -d "apps/python-api/venv" ]]; then
    PY_VENV_PATH="venv"
else
    echo -e "${RED}Error: Python仮想環境が見つかりません (apps/python-api/.venv または apps/python-api/venv)${NC}"
    echo "以下のいずれかのコマンドで仮想環境を作成してください (uv 推奨):"
    echo "cd apps/python-api && uv venv"
    echo "uv を使わない場合: python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements_simple.txt"
    exit 1
fi

# ログディレクトリの作成
mkdir -p "${FRONTEND_LOG_DIR}" "${BACKEND_LOG_DIR}"

# Pythonバックエンドの起動
echo -e "${BLUE}1. Pythonバックエンドサーバーを起動中...${NC}"
cd "${REPO_ROOT}/apps/python-api"
source "${PY_VENV_PATH}/bin/activate"

# Ensure required Python dependencies are installed (FastAPI, etc.)
REQUIREMENTS_FILE=""
if [[ -f "requirements_simple.txt" ]]; then
  REQUIREMENTS_FILE="requirements_simple.txt"
elif [[ -f "requirements.txt" ]]; then
  REQUIREMENTS_FILE="requirements.txt"
fi

if [[ -n "$REQUIREMENTS_FILE" ]]; then
  if ! python - <<'PY' >/dev/null 2>&1
import fastapi  # noqa: F401
PY
  then
    echo -e "${YELLOW}   Python依存関係をインストール中 (${REQUIREMENTS_FILE})...${NC}"
    python -m pip install -r "$REQUIREMENTS_FILE"
  fi
fi

nohup python simple_app.py > "${BACKEND_LOG_DIR}/python-api.log" 2>&1 &
PYTHON_PID=$!
cd "${REPO_ROOT}"

# Pythonサーバーの起動待機
echo -e "${YELLOW}   Pythonサーバーの起動を待機中...${NC}"
for i in {1..30}; do
    if curl -s http://localhost:8001/ > /dev/null 2>&1; then
        echo -e "${GREEN}   ✓ Pythonバックエンドが起動しました (PID: $PYTHON_PID)${NC}"
        break
    fi
    if [[ $i -eq 30 ]]; then
        echo -e "${RED}   ✗ Pythonバックエンドの起動に失敗しました${NC}"
        echo "ログを確認してください: tail -f ${BACKEND_LOG_DIR}/python-api.log"
        kill $PYTHON_PID 2>/dev/null || true
        exit 1
    fi
    sleep 1
done

# Next.jsフロントエンドの起動
echo -e "${BLUE}2. Next.jsフロントエンドサーバーを起動中...${NC}"
nohup npm run dev > "${FRONTEND_LOG_DIR}/nextjs-frontend.log" 2>&1 &
NEXTJS_PID=$!

# Next.jsサーバーの起動待機
echo -e "${YELLOW}   Next.jsサーバーの起動を待機中...${NC}"
for i in {1..60}; do
    # ポート3000または3002をチェック
    if curl -s http://localhost:3000/ > /dev/null 2>&1; then
        FRONTEND_PORT=3000
        break
    elif curl -s http://localhost:3002/ > /dev/null 2>&1; then
        FRONTEND_PORT=3002
        break
    fi
    if [[ $i -eq 60 ]]; then
        echo -e "${RED}   ✗ Next.jsフロントエンドの起動に失敗しました${NC}"
        echo "ログを確認してください: tail -f ${FRONTEND_LOG_DIR}/nextjs-frontend.log"
        kill $PYTHON_PID $NEXTJS_PID 2>/dev/null || true
        exit 1
    fi
    sleep 2
done

echo -e "${GREEN}   ✓ Next.jsフロントエンドが起動しました (PID: $NEXTJS_PID)${NC}"

# プロセスIDをファイルに保存
echo "$PYTHON_PID" > .python-api.pid
echo "$NEXTJS_PID" > .nextjs-frontend.pid

# 起動完了メッセージ
echo -e "${GREEN}"
echo "╔══════════════════════════════════════╗"
echo "║        🎉 起動完了！ 🎉               ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"
echo -e "${BLUE}📍 アクセス先:${NC}"
echo -e "   • フロントエンド: ${GREEN}http://localhost:${FRONTEND_PORT}${NC}"
echo -e "   • バックエンドAPI: ${GREEN}http://localhost:8001${NC}"
echo ""
echo -e "${BLUE}📝 ログファイル:${NC}"
echo -e "   • Python: ${YELLOW}${BACKEND_LOG_DIR}/python-api.log${NC}"
echo -e "   • Next.js: ${YELLOW}${FRONTEND_LOG_DIR}/nextjs-frontend.log${NC}"
echo ""
echo -e "${BLUE}🛑 サーバー停止:${NC}"
echo -e "   • ${YELLOW}./tools/scripts/dev/stop-dev.sh${NC} または ${YELLOW}Ctrl+C${NC}"
echo ""
echo -e "${BLUE}🔧 機能テスト:${NC}"
echo -e "   1. ブラウザで http://localhost:${FRONTEND_PORT} にアクセス"
echo -e "   2. 原子座標エディタに移動"
echo -e "   3. Table Aにサンプルデータをペースト:"
echo -e "      ${YELLOW}C 0.000 0.000 0.000${NC}"
echo -e "      ${YELLOW}O 1.200 0.000 0.000${NC}"
echo -e "      ${YELLOW}H -0.500 0.866 0.000${NC}"
echo -e "   4. スーパーセル作成で2x2x1を選択して実行"
echo ""

# ログの監視（オプション）
echo -e "${YELLOW}リアルタイムログを表示中... (Ctrl+Cで終了)${NC}"
echo "----------------------------------------"

# トラップでクリーンアップ
trap 'echo -e "\n${YELLOW}サーバーを停止中...${NC}"; kill $PYTHON_PID $NEXTJS_PID 2>/dev/null || true; rm -f .python-api.pid .nextjs-frontend.pid; exit 0' INT

# ログを並行表示
tail -f "${BACKEND_LOG_DIR}/python-api.log" "${FRONTEND_LOG_DIR}/nextjs-frontend.log"
