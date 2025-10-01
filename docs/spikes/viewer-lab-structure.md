# Viewer Lab ページ設計メモ

## 目的
Spike worktree 内で作成する `/viewer-lab` ページの構成案とコンポーネント分割を事前に整理し、PoC 実装の初期セットアップを円滑にする。

## ページ構成
- `src/app/viewer-lab/page.tsx`
  - クライアントコンポーネント (`"use client"`)
  - 共通操作パネル (モデル選択、背景色、透明度、ラベル ON/OFF)
  - 3 カラムレイアウトで `ViewerPanel` を 3 つ並列

- `src/app/viewer-lab/_components/viewer-panel.tsx`
  - タイトル、利用ライブラリ名、公式リンク
  - 子コンポーネントとして各ビューワーラッパーを受け取り、状態とイベントを注入

- `src/app/viewer-lab/_components/*`
  - `3dmol-viewer.tsx`
  - `molstar-viewer.tsx`
  - `miew-viewer.tsx`

## 状態管理案
- React `useState` でグローバルにモデル選択・表示制御を保持
- モデルデータは `atomsToPdb` など既存ユーティリティから生成した PDB 文字列を利用
- 各ビューコンポーネントには以下の props を渡す：
  - `model?: { id: string; pdb: string; color: string; opacity: number; showLabel: boolean }[]`
  - `background: string`

## 共有ユーティリティ
- `src/app/viewer-lab/_lib/sample-data.ts`
  - 既存 `AtomicCoordinateEditor` のサンプル原子配列を再利用
  - A/B モデル用の PDB 文字列生成を提供

## 検証ノート
- 各ライブラリで `Blob` からの読み込みが可能かを確認
- 透明度・ラベル API の差異を抽象化し、必要に応じてラッパー内でフォールバック
- 表示初期化のリトライロジックを実装して、`useEffect` タイミング差を吸収

## スタイル
- Tailwind/Vite 既存設定に合わせ、`grid grid-cols-1 md:grid-cols-3 gap-4` を想定
- モバイル表示では縦積みになるようレスポンシブ対応

## 今後の TODO
- 各ビューワー用 `README` 作成 (依存/制約/メモ)
- パフォーマンス計測用の簡易 `console.time` ラッパーを追加するか検討
- スクリーンショットキャプチャ手順を残す
