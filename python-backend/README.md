# QE Studio Python Backend

Quantum Espresso ファイル処理のためのPython FastAPI バックエンド

## 機能

- QEファイルのアップロード・管理
- ファイル形式の変換 (XYZ, CIF, PDB, JSON)
- 分子構造の解析・可視化
- Supabase JWT認証
- 計算結果の処理

## セットアップ

### 1. 環境変数の設定

```bash
# .env ファイルを作成
cp .env.example .env

# 必要な環境変数を設定
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 2. 依存関係のインストール

```bash
# Python仮想環境の作成 (uv 推奨)
uv venv  # uv を使用しない場合は python -m venv .venv

# 仮想環境のアクティベート
# Windows:
.venv\Scripts\activate
# Unix/Mac:
source .venv/bin/activate

# 依存関係のインストール
uv pip sync requirements.txt  # または pip install -r requirements.txt
```

### 3. サーバーの起動

```bash
# 開発モード
python app.py

# または
uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

## API エンドポイント

### ヘルスチェック
- `GET /` - 基本的なヘルスチェック
- `GET /health` - 詳細なヘルスチェック

### ファイル管理
- `POST /api/files/upload` - ファイルアップロード
- `GET /api/files/list` - ファイル一覧取得
- `GET /api/files/{file_id}/validate` - ファイル検証
- `DELETE /api/files/{file_id}` - ファイル削除

### 計算管理
- `POST /api/calculations/start` - 計算開始
- `GET /api/calculations/list` - 計算一覧
- `GET /api/calculations/{calc_id}` - 計算詳細
- `DELETE /api/calculations/{calc_id}` - 計算キャンセル

### 構造処理
- `GET /api/structures/{file_id}/info` - 構造情報取得
- `POST /api/structures/{file_id}/convert` - 構造変換
- `GET /api/structures/{file_id}/visualization` - 可視化データ
- `GET /api/structures/{file_id}/properties` - 物性計算

## 認証

Supabase JWT トークンを Authorization ヘッダーで送信:

```
Authorization: Bearer <jwt_token>
```

## サポートされるファイル形式

### 入力形式
- `.in`, `.inp` - Quantum Espresso 入力ファイル
- `.out` - Quantum Espresso 出力ファイル
- `.xyz` - XYZ座標ファイル
- `.cif` - Crystallographic Information File
- `.xsf` - XCrysden Structure File

### 出力形式
- `xyz` - XYZ座標ファイル
- `cif` - Crystallographic Information File
- `pdb` - Protein Data Bank ファイル
- `json` - JSON形式の構造データ

## 開発

### テスト実行

```bash
pytest
```

### ドキュメント

FastAPI自動生成ドキュメント:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- プロジェクト全体の統合手順: [../docs/setup/python-integration.md](../docs/setup/python-integration.md)

## 本番デプロイ

### Docker使用

```bash
# Dockerイメージの作成
docker build -t qe-studio-backend .

# コンテナ実行
docker run -p 8000:8000 --env-file .env qe-studio-backend
```

### Render.com

1. GitHubリポジトリを接続
2. 環境変数を設定
3. ビルドコマンド: `pip install -r requirements.txt`
4. 開始コマンド: `uvicorn app:app --host 0.0.0.0 --port $PORT`

## 注意事項

- 実際のQuantum Espresso計算実行には計算クラスターとジョブキューが必要
- ファイルサイズは100MB以下に制限
- アップロードされたファイルはSupabase Storageに保存
- デモ実装では実際のQE計算は行わず、モックデータを返します

## トラブルシューティング

### よくある問題

1. **ImportError: ASE/pymatgen not found**
   ```bash
   pip install ase pymatgen
   ```

2. **Supabase connection error**
   - 環境変数が正しく設定されているか確認
   - Supabaseプロジェクトのアクセス許可を確認

3. **JWT verification failed**
   - JWKSエンドポイントへのアクセスを確認
   - JWT トークンの有効期限を確認

## ライセンス

MIT License
