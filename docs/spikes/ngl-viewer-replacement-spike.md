# NGL.js ビューワー代替スパイク計画

## 背景
- `AtomicCoordinateEditor` は `NGLViewer` コンポーネント経由で NGL.js を CDN から読み込み、PDB 変換と `ball+stick` 表現、ラベル表示、背景色切り替えなどを提供している。
- ビューワー部分は `src/app/_components/ngl-viewer.tsx` に閉じており、React/Next.js 側とは疎結合なため、別ライブラリの PoC を切り出しやすい構造になっている。
- NGL.js はプロトタイプ由来のレガシー実装であり、最新の TypeScript/React 環境との相性や開発体験、メンテナンス性を再評価したい。

## ゴール
- 代替候補ライブラリの技術調査と比較表を整備し、ユースケース別の推奨案を示す。
- Next.js/React/TypeScript での実装容易性や既存コードとの置き換えコストを把握する。
- 必要に応じてビューワー比較用の簡易ページを作成し、Codex CLI からも再現しやすいサンプルコードを残す。
- Spike Issue で作業スコープ・完了条件を明文化し、分割した Git worktree で PoC 作業を進められる状態にする。

## 比較対象ライブラリ

### 3Dmol.js
- WebGL ベースの BSD 3-Clause ライブラリ。PDB/SDF/XYZ など多数フォーマットをサポートし、球・棒・サーフェスなど表現が豊富 ([3Dmol.js README](https://raw.githubusercontent.com/3dmol/3Dmol.js/master/README.md)、[npm パッケージ](https://www.npmjs.com/package/3dmol))。
- jQuery スタイルの API（`$3Dmol.createViewer`）を中心に、Promise でロード完了を扱う。TypeScript 型定義は同梱されていないが、コミュニティ製の React ラッパー（例: [Autodesk/molecule-3d-for-react](https://raw.githubusercontent.com/autodesk/molecule-3d-for-react/master/README.md)）が存在。
- CDN/UMD 形式も提供されており、SSR 回避のための動的 import が組みやすい。活発に更新されており、週次ダウンロード数も高い。

### Mol*
- PDBe/RCSB が主導する次世代ビューワーで、公式 UI コンポーネントは React 製。大規模構造や動的解析、MolQL ベースのクエリなど高機能が特徴 ([molstar README](https://raw.githubusercontent.com/molstar/molstar/master/README.md)、[npm パッケージ](https://www.npmjs.com/package/molstar))。
- プラグイン API が豊富で、`mol-plugin-ui` による既存 UI 活用も可能。設定・データモデルは TypeScript で提供され、厳密な型安全性が期待できる。
- 依存関係とビルド体験は重く、SSR 非対応部分が多いため Next.js では `dynamic(() => import(...), { ssr: false })` 等でのラップが必須。初期化コード量が多い点を PoC で検証する必要がある。
- 公式ドキュメントは GitHub Pages (viewer-docs) に集約。統合事例が豊富で、長期保守の安心感がある ([viewer-docs/integrations](https://raw.githubusercontent.com/molstar/viewer-docs/master/docs/integrations.md))。

### Miew
- EPAM Systems による MIT ライセンスのビューワー。UMD/ESM を提供し、Webpack など各種バンドラ向けのサンプルが公式に整理されている ([Embedding ガイド](https://lifescience.opensource.epam.com/miew/embed.html)、[npm パッケージ](https://www.npmjs.com/package/miew))。
- Lodash・Three.js への依存が明示されており、CDN 版も利用可能。内蔵コマンドラインや AR/VR 拡張などリッチな機能を持つ一方、React 専用のラッパーは存在しないため自前でライフサイクル管理を実装する必要がある。
- 最終リリースは 0.11.0（約 1 年前）で、更新頻度は 3Dmol/Mol* より低め。API 仕様が比較的安定しているかを PoC で確認する。

### 追加候補の探索
- 調査の過程で React 互換の軽量ビューワーが見つかった場合（例: `react-molviewer` ラッパーや Web Components ベースのツールなど）、同じフレームワークで簡易比較を実施する。
- 追加候補を扱う際も同じ評価観点で比較表に統合する。

## 評価観点
1. **React/Next.js 互換性**: ESM/UMD 形式、SSR 非対応の制約、`useEffect` 初期化の容易さ、型定義の有無。
2. **機能性**: 対応フォーマット、マルチモデル表示、Representation 種類（ball+stick、cartoon、surface、label 等）、測定ツール、エクスポート機能。
3. **性能・UX**: レンダリング品質、巨大構造時の FPS、メモリ消費、リサイズ・レスポンシブ対応、タッチ操作。
4. **開発体験**: ドキュメント整備度、サンプルコード、API 一貫性、Codex CLI での実装時に躓きそうなポイント。
5. **拡張性/エコシステム**: プラグイン API、スクリプト制御、既存コンポーネントとの統合しやすさ、ライセンス条件。
6. **保守性**: リリース頻度、コミュニティ活動、Issue レスポンス、セキュリティリスク有無。

## 調査・実装タスク案

| フェーズ | タスク | 補足 |
| --- | --- | --- |
| 1. デスクリサーチ | 各ライブラリの公式ドキュメント・サンプル・既存 React ラッパーを調査し、評価観点に沿ってメモ化 | 必要なら追加候補を探索 |
| 2. PoC 実装 | Next.js アプリにビューワー比較用ページ (`/viewer-lab` 仮称) を作成し、3 ライブラリの最小実装を並列表示 | 既存 `NGLViewer` への影響を避けるため独立ページで実装 |
| 3. 機能検証 | 色変更、複数モデル読み込み、透明度、ラベル表示、カメラリセット等を試験し、イベント/API 差異を記録 | 既存 `AtomicCoordinateEditor` の主要操作を再現できるか確認 |
| 4. DX 評価 | Codex CLI からの操作ログを残し、どこで詰まりやすいかをレビュー | インストール/ビルド所要時間、型補完の有無など |
| 5. レポート作成 | Spike Issue で進捗を報告しつつ、最終的に `docs/spikes` 下のレポートにまとめる | 機能比較表・推奨シナリオ・参考リンクを含む |

## ブランチおよび Git worktree 方針
- ベースブランチ: `main`
- スパイク専用ブランチ: `spike/molecular-viewer-comparison`
- 作業ディレクトリ: `git worktree add ../qe-studio-viewer-spike spike/molecular-viewer-comparison`
  - 本体リポジトリとは分離したワークツリーで PoC ページを実装し、不要ファイルが既存開発に影響しないようにする。
- Worktree 内で PoC を進め、最終的な知見を Issue/ドキュメントに反映。必要に応じて成果コードはアーカイブとして残す。

## 期待アウトプット
- `docs/spikes/` 配下に詳細レポート（比較表・ユースケース別推奨案・DX 所感・サンプルコードの参照方法）。
- Spike Issue コメントでの進捗ログ、最終結論のサマリ。
- PoC 用 Next.js ページ（`/viewer-lab` など）と最小ラッパーコンポーネント（各ライブラリ用）をワークツリー上に作成。
- 置き換え可否に関する提案（全面移行 / 機能限定移行 / 比較ページ併設など）。

## 未解決事項・確認事項
- Mol* の重厚なセットアップを簡素化するための最小初期化コードの調査が必要（PluginBuilder か ViewerApps を利用するか）。
- 3Dmol.js の TypeScript 型フィードバックパターン：自作 d.ts 追加が必要か、既存コミュニティ型を流用できるか確認。
- `AtomicCoordinateEditor` で使用している `Blob` ベースの PDB ロード処理を各ライブラリでどの程度再利用できるか。
- 既存 UI との整合（背景切替、モデル A/B 管理、透明度スライダー等）の要件優先度。

## 参考リンク
- 3Dmol.js README: https://raw.githubusercontent.com/3dmol/3Dmol.js/master/README.md
- 3Dmol.js npm: https://www.npmjs.com/package/3dmol
- Molecule-3d-for-react README: https://raw.githubusercontent.com/autodesk/molecule-3d-for-react/master/README.md
- Mol* README: https://raw.githubusercontent.com/molstar/molstar/master/README.md
- Mol* npm: https://www.npmjs.com/package/molstar
- Mol* Viewer Docs (integrations): https://raw.githubusercontent.com/molstar/viewer-docs/master/docs/integrations.md
- Miew 公式ガイド: https://lifescience.opensource.epam.com/miew/index.html
- Miew Embedding: https://lifescience.opensource.epam.com/miew/embed.html
- Miew npm: https://www.npmjs.com/package/miew

## 期待アウトプット
- `docs/spikes/` 配下に詳細レポート（比較表・ユースケース別推奨案・DX 所感・サンプルコードの参照方法）。
- Spike Issue コメントでの進捗ログ、最終結論のサマリ。
- PoC 用 Next.js ページ（`/viewer-lab` など）と最小ラッパーコンポーネント（各ライブラリ用）をワークツリー上に作成。
- 置き換え可否に関する提案（全面移行 / 機能限定移行 / 比較ページ併設など）。

### Spike Issue 下書き
```
タイトル: Spike: NGL.js ビューワー代替検証 (3Dmol.js / Mol* / Miew)

目的:
- レガシーな NGL.js ビューワーを置き換える現実的な選択肢を調査し、既存アプリケーションへの影響を定性的・定量的に把握する。
- Codex CLI を用いた実装時に発生し得るハマりどころを洗い出し、開発体験向上に向けた推奨事項を提示する。

完了条件:
- 主要候補 (3Dmol.js, Mol*, Miew) の比較レポートと推奨方針を docs/spikes 配下に整備。
- Next.js 上で各ライブラリを動かす最小 PoC を作成し、主要操作 (複数モデル表示、色・透明度・ラベル制御、背景色切替) の実装可否を確認。
- PoC コード／検証手順／参考リンクを Spike Issue に貼り付け、以降の実装に必要な情報を共有。

作業項目 (ドラフト):
1. 現状整理と評価観点の確定 (完了)
2. 候補ライブラリのドキュメント・API 調査 (完了)
3. worktree/ブランチを切り、PoC ページを作成
4. 各ライブラリの最小実装と API 差異の検証
5. 比較レポート／推奨案の文書化
6. Spike 結果のレビューとクローズ判断

リスク/懸念:
- Mol* の依存関係が重く、CI/ビルド時間へ影響する可能性。
- 3Dmol.js の型定義が不足し、TypeScript でラッピングする工数が発生する可能性。
- Miew は更新頻度が低く、長期メンテナンス性に懸念がある。
```

## 未解決事項・確認事項
- Mol* の重厚なセットアップを簡素化するための最小初期化コードの調査が必要（PluginBuilder か ViewerApps を利用するか）。
- 3Dmol.js の TypeScript 型フィードバックパターン：自作 d.ts 追加が必要か、既存コミュニティ型を流用できるか確認。
- `AtomicCoordinateEditor` で使用している `Blob` ベースの PDB ロード処理を各ライブラリでどの程度再利用できるか。
- 既存 UI との整合（背景切替、モデル A/B 管理、透明度スライダー等）の要件優先度。
