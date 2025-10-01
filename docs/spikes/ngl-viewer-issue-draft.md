# Issue Draft: Spike – NGL.js ビューワー代替検証

## 概要
現状の `AtomicCoordinateEditor` が依存している NGL.js はプロトタイプ由来のレガシー実装であり、最新の React/Next.js・TypeScript 環境との整合性や開発体験の観点で課題がある。代替候補 (3Dmol.js / Mol* / Miew など) を比較検証し、次フェーズでの置き換えや併用方針を決定するためのスパイクを行う。

## スコープ
- 3Dmol.js、Mol*、Miew の 3 ライブラリを優先調査し、必要に応じて追加候補も評価
- Next.js 上に PoC ページ (`/viewer-lab` など) を作成し、各ライブラリの最小実装を並列表示
- 主要要件 (複数モデル表示、色/透明度/ラベル制御、背景切替) が実現できるか確認
- 調査結果・比較表・ユースケース別推奨案を `docs/spikes` 配下にまとめる

## 完了条件
1. `docs/spikes/ngl-viewer-replacement-spike.md` を最新化し、比較表・推奨案を含むレポートを作成
2. PoC ページと各ライブラリ用のラッパーコンポーネントを worktree 上に実装し、再現手順を Issue コメントに記録
3. Codex CLI での実装時に発生した課題やワークアラウンドを整理
4. 次アクション (置き換え実装、比較ページ継続運用など) の提案を提示

## 成果物
- `docs/spikes/ngl-viewer-replacement-spike.md`
- `docs/spikes/ngl-viewer-poc-checklist.md`
- PoC コード (worktree)
- Issue コメントでのログ、スクリーンショットや図表 (必要に応じて)

## タスク案
- [ ] worktree/ブランチ作成 (`spike/molecular-viewer-comparison`)
- [ ] PoC ページ作成 (3 カラム表示 + 共通操作 UI)
- [ ] 3Dmol.js 導入 & 操作検証
- [ ] Mol* 導入 & 操作検証
- [ ] Miew 導入 & 操作検証
- [ ] 評価観点に沿った比較表作成
- [ ] 推奨案・リスク・次のステップ整理

## リスク・懸念
- Mol* の依存関係が重く、ビルド/バンドル時間に影響する可能性
- 3Dmol.js に公式 TypeScript 型がなく、補完性が低い懸念
- Miew の更新頻度が低く、長期保守性の評価が必要

## 参考
- `docs/spikes/ngl-viewer-replacement-spike.md`
- `docs/spikes/ngl-viewer-poc-checklist.md`
