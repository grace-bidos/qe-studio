#!/bin/bash
# PyQtプロトタイプ実行環境セットアップスクリプト

echo "=== PyQtプロトタイプ実行環境セットアップ ==="
echo ""

# 仮想環境ディレクトリ
VENV_DIR="pyqt_env"

# 仮想環境が既に存在するかチェック
if [ -d "$VENV_DIR" ]; then
    echo "✅ 仮想環境 '$VENV_DIR' が既に存在します"
else
    echo "📦 仮想環境 '$VENV_DIR' を作成中..."
    python3 -m venv $VENV_DIR
    
    if [ $? -eq 0 ]; then
        echo "✅ 仮想環境の作成に成功しました"
    else
        echo "❌ 仮想環境の作成に失敗しました"
        echo "python3-venv パッケージがインストールされていない可能性があります"
        echo "以下のコマンドでインストールしてください:"
        echo "  sudo apt install python3-venv"
        exit 1
    fi
fi

echo ""
echo "🔧 仮想環境をアクティベート中..."
source $VENV_DIR/bin/activate

echo "📥 PyQt5とその依存関係をインストール中..."
pip install --upgrade pip
pip install PyQt5 PyQtWebEngine

if [ $? -eq 0 ]; then
    echo "✅ PyQt5のインストールに成功しました"
else
    echo "❌ PyQt5のインストールに失敗しました"
    echo "システムレベルの依存関係が不足している可能性があります"
    echo ""
    echo "以下のパッケージを手動でインストールしてください:"
    echo "  sudo apt install python3-dev qt5-default libqt5webkit5-dev"
    echo "  sudo apt install build-essential"
    exit 1
fi

echo ""
echo "🧪 PyQt5のインストールをテスト中..."
python3 -c "import PyQt5.QtWidgets; print('PyQt5.QtWidgets: OK')"
python3 -c "import PyQt5.QtWebEngineWidgets; print('PyQt5.QtWebEngineWidgets: OK')"

if [ $? -eq 0 ]; then
    echo "✅ PyQt5のテストに成功しました"
else
    echo "⚠️ PyQt5のテストで問題が発生しました"
fi

echo ""
echo "=== セットアップ完了 ==="
echo ""
echo "📋 使用方法:"
echo "1. 仮想環境をアクティベート:"
echo "   source pyqt_env/bin/activate"
echo ""
echo "2. PyQtプロトタイプを起動:"
echo "   python3 prototype-pyqt.py"
echo ""
echo "3. 作業完了後、仮想環境を無効化:"
echo "   deactivate"
echo ""
echo "🎯 検証実行時は、必ず仮想環境をアクティベートしてから実行してください"