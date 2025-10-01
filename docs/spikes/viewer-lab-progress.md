# Viewer Lab Spike Progress (2025-02-14)

## 概要
- ブランチ: `spike/molecular-viewer-comparison`
- Worktree: `../qe-studio-viewer-spike`
- 目的: 3Dmol.js / Mol* / Miew を Next.js で同一 UI から操作する PoC を構築し、NGL.js 代替の実現性を検証する。

## 実装状況
- `/viewer-lab` ページに以下の比較用コントロールを導入
  - モデル表示 ON/OFF、ラベル表示、カラー変更 (`input[type=color]`)、不透明度スライダー
  - 表示モード（Ball+Stick / Cartoon / Wireframe）切り替え
  - 背景色（白/黒）切り替え、各ビューアー用カメラリセットボタン
- `createInitialModels()` でサンプル PDB を生成し、統一データ構造 (`ViewerModel`) を通じて各ライブラリへ受け渡し。
- データセット切替 UI に RCSB PDB から任意の ID を読み込むフォームを追加し、カスタムデータセットを比較対象へ即時追加可能に。
- 3Dmol.js: 自動回転トグル・複数モデル描画・スタイル切替（stick/cartoon/line）・透過度・ラベル表示を実装し、ロード時間/モデル数メトリクスを表示。
- Mol*: `Viewer` API で複数モデルを同時構築し、表示モード（ball-and-stick / cartoon / polymer-trace）とカラーテーマ (Uniform / Chain ID / Hydrophobicity) の切替、背景色制御、ラベル表示、ロード時間メトリクスを実装。
- Miew: 動的 import + `multiFile` 設定で複数モデルを順次ロードし、表示モード上書き（Ball+Stick / Cartoon / Wireframe）とカラー反映、背景色・カメラリセット、ロード時間メトリクス表示に対応。
- 各カード下部に最新のロード所要時間とモデル数を表示し、レンダリング性能の比較を支援。

## 追加ライブラリ
- `3dmol`
- `molstar`
- `miew`
- `lodash`
- `three`

## 既知の課題 / TODO
- Mol*: 表示モードごとのパラメータ調整（例: wireframe の太さ、cartoon の品質）や巨大構造のパフォーマンス計測が未実施。
- Miew: `setOptions` 経由の色・表現切替は暫定実装（UniformColorer 前提）。公式 API の確認とベストプラクティス化が必要。
- 共通: 透明度やカメラ状態の同期、ラベル挙動の差異などを比較表へ反映。操作ログ・スクリーンショットを取得して Spike レポートを更新。
- Lint: レガシーコード起因で `npm run lint` が失敗する状況は継続。PoC ファイル個別の lint 結果は問題なしである旨を記録。
- テスト: `/viewer-lab` ページ向けの snapshot / Playwright テスト追加を検討。

## 実行手順 (PoC)
```
# worktree へ移動
cd ../qe-studio-viewer-spike

# 依存関係をインストール (初回のみ)
npm install

# dev サーバー起動
npm run dev

# ブラウザで http://localhost:3000/viewer-lab を開く
```

## メモ
- `src/app/viewer-lab/_components/molstar-viewer.tsx` のラベル追加は try/catch でラップしており、Mol* 側 API 仕様に合わせた微調整が必要。
- `MiewViewer` は `sandbox="allow-scripts"` で実行。外部リソースへのアクセスを減らすため、将来的にローカル bundle 化を検討。
- 3Dmol.js のラベルは `model.getCenter()` を利用しており、巨大分子の場合は個別原子ラベルへの拡張が必要。
