# Python バックエンド統合ガイド

QE Studio に Python 科学計算機能が統合されました。既存の TypeScript 計算処理を ASE/Pymatgen ライブラリに置き換えることで、より高精度で豊富な分子計算機能を提供します。

## 🚀 クイックスタート

### 1. Python 依存関係のインストール

```bash
# 基本パッケージのインストール
npm run python:install

# 手動でのインストール（推奨）
cd python-backend
pip install -r requirements_simple.txt
```

### 2. Python API サーバーの起動

```bash
# npm スクリプトで起動
npm run python:start

# 手動で起動
cd python-backend
python start_simple.py
```

### 3. Next.js 開発サーバーの起動

```bash
# 別のターミナルで
npm run dev
```

## 🔧 機能概要

### TypeScript → Python 置き換え済み機能

| 元の機能 | Python版 | 改善点 |
|---------|----------|--------|
| `parseXyzBlock()` | tRPC `/parse-xyz` | より厳密な解析、エラーハンドリング改善 |
| `calculateDistance()` | tRPC `/calculate-distance` | NumPy使用で高精度計算 |
| `atomsToPdb()` | tRPC `/convert-format` | PDB標準準拠、複数形式対応 |

### Supercell ユーティリティ

新しいスーパーセル API はレイヤード構造の構築や格子変換をサポートします。

| エンドポイント | 概要 |
|-----------------|------|
| `POST /api/supercell/lattice/from-vectors` | `CELL_PARAMETERS` ベクトルから格子定数 (a, b, c, cos) を取得 |
| `POST /api/supercell/lattice/to-vectors` | 格子定数から直交ベクトルを再構築 |
| `POST /api/supercell/fold` | 原子座標を単位格子内に折りたたみ |
| `POST /api/supercell/build` | シーケンス (`AB,AA` 等) に基づいてスーパーセルを構築 |

すべてのエンドポイントは Python API が利用できない場合、自動的に TypeScript 実装へフォールバックします。

### 新機能（ASE使用時）

- **分子構造解析**: 化学式自動生成、重心計算、分子量計算
- **拡張形式変換**: XYZ ⇄ PDB ⇄ JSON
- **高度な距離計算**: 周期境界条件対応（将来実装）

## 🖥️ UI の使い方

### 拡張機能パネル

メインページの「拡張機能を表示」をクリックして Python 機能にアクセス：

1. **Python API 接続状況** - 緑色なら正常、オレンジ色ならフォールバック動作中
2. **高度な XYZ 解析** - Python パワーでより厳密な座標解析
3. **分子構造解析** - ASE による化学式・物性計算
4. **PDB ファイル出力** - Python 生成の高品質 PDB ファイル

### フォールバック機能

Python API が利用できない場合、既存の TypeScript ロジックに自動フォールバック：

- 基本的な XYZ 解析は継続動作
- 距離計算は従来通り
- PDB 変換も互換性を保持

## 🔧 開発者向け情報

### アーキテクチャ

```
Next.js Frontend
    ↓ tRPC
TypeScript API Router (/src/server/api/routers/calculations.ts)
    ↓ HTTP
Python FastAPI Server (/python-backend/simple_app.py)
    ↓ 
ASE/Pymatgen/NumPy
```

### 主要ファイル

- `/src/lib/atom-types-async.ts` - 非同期版計算ユーティリティ
- `/src/server/api/routers/calculations.ts` - tRPC 計算ルーター
- `/python-backend/simple_app.py` - Python API サーバー
- `/src/app/_components/enhanced-controls.tsx` - UI 拡張パネル

### 環境変数

```bash
# Next.js (.env.local)
PYTHON_API_URL=http://localhost:8001  # Python API URL (デフォルト)

# Python (オプション)
PORT=8001  # Python サーバーのポート
```

## 🧪 テスト

### 統合テストの実行

```bash
# 1. Python サーバー起動
npm run python:start

# 2. Next.js サーバー起動（別ターミナル）
npm run dev

# 3. ブラウザでテスト
# http://localhost:3000 にアクセス
# 「拡張機能を表示」をクリック
# サンプル XYZ データで各機能をテスト
```

### サンプルデータ

```
C 0.000 0.000 0.000
O 1.200 0.000 0.000  
H -0.500 0.866 0.000
```

## 📈 パフォーマンス

- **Python API 利用時**: ASE/NumPy による高速計算
- **フォールバック時**: TypeScript 計算（互換性維持）
- **応答時間**: 通常 < 100ms（ローカル環境）

## 🛠️ トラブルシューティング

### よくある問題

1. **"Python API 利用不可" 表示**
   ```bash
   # Python サーバーが起動しているか確認
   curl http://localhost:8001/
   ```

2. **依存関係エラー**
   ```bash
   cd python-backend
   pip install -r requirements_simple.txt
   ```

3. **ポート競合**
   ```bash
   # 環境変数で変更
   PORT=8002 python start_simple.py
   ```

4. **tRPC エラー**
   - Next.js サーバーを再起動
   - ブラウザキャッシュをクリア

## 🚀 今後の拡張予定

- [ ] Quantum Espresso ファイル (.in/.out) 本格対応
- [ ] 周期境界条件計算
- [ ] 結晶構造解析機能
- [ ] バンド構造・状態密度計算
- [ ] 構造最適化機能

## 📝 注意事項

- Python API は **開発用途** です。本番環境では適切なデプロイ設定が必要
- 大量データ処理時はタイムアウト設定に注意
- ASE がない環境では一部機能が制限されます

---

**Happy Coding!** 🎉 

Python の科学計算パワーで QE Studio をより強力にしましょう！
