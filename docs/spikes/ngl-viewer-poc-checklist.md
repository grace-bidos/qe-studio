# NGL.js 代替ビューワー PoC チェックリスト

## Git 運用
1. `git fetch origin` で最新化。
2. `git switch main` → `git pull`。
3. Spike ブランチを作成: `git switch -c spike/molecular-viewer-comparison`。
4. worktree 分割（任意）: `git worktree add ../qe-studio-viewer-spike spike/molecular-viewer-comparison`。
5. PoC 作業は worktree 側で実施し、main には影響しないようにする。
6. スパイク終了時は作業ブランチを push せず、成果物のみドキュメント化。

## Next.js PoC ページ作成
- 新規ルート例: `src/app/viewer-lab/page.tsx`。
- レイアウト: 3 列グリッドで各ライブラリを並列表示。
- 共通 UI: モデル選択、背景色／透明度／ラベル切替ボタン。
- PDB データ: 既存 `atomsToPdb` ユーティリティを利用するか、固定 PDB サンプル文字列を使用。

## 各ライブラリ実装タスク

### 3Dmol.js
- `npm install 3dmol` を PoC worktree に導入。
- SSR 対策: `useEffect` で `window` チェックの上、`$3Dmol.createViewer` を実行。
- TypeScript: 型未提供のため `declare const $3Dmol: any;` で暫定対応し、型補完不足点をメモ。
- 操作確認: 複数モデル追加、色指定 (`setStyle`)、透明度 (`opacity`)、ラベル (`addLabel`)。

### Mol*
- `npm install molstar`。
- 必要に応じて `import 'molstar/lib/mol-plugin-ui/skin/light.scss';` などの CSS ローダー設定を確認。
- `PluginSpec` と `DefaultPluginUISpec` を使った最小初期化コードを作成。
- モデル読み込みは `plugin.builders.data.download` + `parseTrajectory` を利用し、Blob から読み込めるかを検証。
- 重量級依存によるビルド時間・バンドルサイズを観測し、メモ化。

### Miew
- `npm install miew three lodash`。
- SSR 非対応のため `dynamic(() => import('./MiewViewer'), { ssr: false })` を検討。
- `new Miew({ container, load })` で初期化し、`viewer.add(...)` 系 API を試す。
- 外部 CSS (`import 'miew/dist/Miew.min.css'`) の扱いとビルド設定の影響を記録。

## 評価ログに含める項目
- セットアップ所要時間 / 発生したエラー。
- 型補完・TS サポート状況。
- 主要操作の実装難易度とコード量。
- 既存 `AtomicCoordinateEditor` への組み込み時に想定される調整点。
- バンドルサイズ・パフォーマンスへの影響試算（確認できる範囲で）。

## レポート作成テンプレ
- 背景と目的の再掲。
- ライブラリ別サマリ (長所/短所/懸念/実装サンプルリンク)。
- ユースケース別推奨案。
- 工数・リスク評価、次アクション提案。
- 参考リンク一覧。

## 追加検討事項
- 他ビューワー候補が見つかった場合は追記し、同条件で再検証。
- レポート完了後、NGL 差し替えの本実装タスク（別 Issue）を起票するかどうか判断。
