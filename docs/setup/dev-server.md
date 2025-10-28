# QE Studio 開発サーバー起動ガイド

## 🚀 簡単起動（推奨）

### 起動
```bash
./scripts/dev/start-dev.sh
```

### 停止
```bash
./scripts/dev/stop-dev.sh
```

または起動中に `Ctrl+C`

## 📋 詳細説明

### start-dev.sh の機能
- **自動クリーンアップ**: 既存のサーバープロセスを安全に停止
- **順次起動**: Pythonバックエンド → Next.jsフロントエンドの順で起動
- **ヘルスチェック**: 各サーバーの起動完了を確認
- **ログ管理**: `artifacts/logs/` 配下にログファイルを集約生成
- **リアルタイム監視**: 起動後はリアルタイムでログを表示

### 起動される内容
1. **Pythonバックエンド** (http://localhost:8001)
   - FastAPI + ASE を使用したスーパーセル作成API
   - `/create-supercell` エンドポイント

2. **Next.jsフロントエンド** (http://localhost:3000 または 3002)
   - 原子座標エディタ UI
   - 3D 分子可視化
   - スーパーセル作成インターフェース

## 🔧 トラブルシューティング

### 起動に失敗する場合

1. **Python仮想環境の準備**
   ```bash
   cd python-backend
   # 推奨: uv で仮想環境を作成
   uv venv
   source .venv/bin/activate
   uv pip sync requirements_simple.txt

   # もしくは標準ライブラリの venv
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements_simple.txt
   ```

2. **Node.js依存関係の確認**
   ```bash
   npm install
   ```

3. **ポート衝突の解決**
   ```bash
   # 使用中のポートを確認
   netstat -tlnp | grep -E ":3000|:3002|:8001"
   
   # プロセスを手動停止
   ./scripts/dev/stop-dev.sh
   ```

### ログの確認

```bash
# Python バックエンドログ
tail -f artifacts/logs/backend/python-backend.log

# Next.js フロントエンドログ  
tail -f artifacts/logs/frontend/nextjs-frontend.log

# 両方同時に表示
tail -f artifacts/logs/backend/python-backend.log artifacts/logs/frontend/nextjs-frontend.log
```

## 🎯 機能テスト手順

1. **アクセス**: http://localhost:3000 (または表示されたポート)

2. **原子座標エディタに移動**

3. **Table Aにサンプルデータを入力**:
   ```
   C 0.000 0.000 0.000
   O 1.200 0.000 0.000  
   H -0.500 0.866 0.000
   ```

4. **スーパーセル作成**:
   - x: 2, y: 2, z: 1 に設定
   - 「スーパーセル作成 → B」ボタンをクリック

5. **結果確認**:
   - Table B に12個の原子が表示される（3原子 × 2 × 2 × 1）
   - 3D ビューアでスーパーセルが可視化される

## 📁 ファイル構造

```
qe-studio/
├── scripts/
│   └── dev/
│       ├── start-dev.sh      # 開発サーバー起動スクリプト
│       └── stop-dev.sh       # 開発サーバー停止スクリプト
├── artifacts/
│   └── logs/             # ログディレクトリ
│       ├── backend/
│       │   └── python-backend.log
│       └── frontend/
│           └── nextjs-frontend.log
├── .python-backend.pid   # Python プロセスID
├── .nextjs-frontend.pid  # Next.js プロセスID
└── python-backend/
    └── simple_app.py     # FastAPI バックエンド
```

## 🎨 スクリプトの特徴

- **カラフルな出力**: 見やすいカラー表示
- **エラーハンドリング**: 詳細なエラーメッセージ
- **プロセス管理**: PIDファイルによる安全な管理
- **ポート検出**: 自動的に利用可能なポートを使用
- **ログ統合**: 一箇所でのログ管理

## ⚡ 高速起動のコツ

初回セットアップ後は、以下のコマンドだけで即座に起動できます:

```bash
./scripts/dev/start-dev.sh
```

これで Python + Next.js の両方が自動的に起動し、ブラウザでアクセス可能になります！

## 🧪 テスト成果物の保存先

- Playwright HTML レポート: `artifacts/tests/playwright/html/index.html`
- Playwright トレース / スクリーンショット: `artifacts/tests/playwright/raw/`
- Edge ケース検証スクリプト出力: `artifacts/tests/scripts/edge-cases/`
