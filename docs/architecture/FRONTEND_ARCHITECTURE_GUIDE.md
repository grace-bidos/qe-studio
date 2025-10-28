# フロントエンドアーキテクチャガイド

## 目的
大規模な UI 拡張や機能追加に向けて、モノレポ構成・アプリ境界・データ取得レイヤなどの「変えない前提」を明文化します。本ガイドは `apps/web` を中心にしたフロントエンド開発での標準です。

## リポジトリ構成
- **モノレポ分割**: `apps/*` はアプリケーション、`packages/*` は共有ライブラリを配置します。ドメイン固有ロジック、UI キット、API 契約などを順次 `packages` に抽出します。
- **パスエイリアス**: `tsconfig.json` に以下のエイリアスを追加します（実装タイミングは Storybook 導入時に合わせてスプリント内で実施）。
  - `@ui/*` → `packages/ui/*`
  - `@lib/*` → `packages/lib/*`
  - `@contracts/*` → `packages/contracts/*`
- **責務の分離**:
  - UI/プレゼンテーション: `packages/ui`
  - 業務ロジック: `packages/lib`
  - サーバ通信・DTO: `packages/contracts`
  - アプリ固有（ページ構成/ルーティング）: `apps/web`

## React Server Components と Client Components
- **原則**: ページ・レイアウト・データ取得は RSC を標準とし、ブラウザ API・インタラクションが必要な箇所のみ Client Component を使用します。
- **Client 化条件**:
  - イベントハンドラで DOM や Web API を直接操作する必要がある
  - グローバル状態（React Query、Zustand など）にアクセスする
  - 3D 表示などブラウザ限定ライブラリを用いる
- **設計パターン**:
  - RSC → Client コンポーネントを props 経由で構成する
  - フォーム送信は Server Action を優先し、React Query のミューテーションは非同期処理やリトライが必要なケースに限定

## サーバ / API レイヤ
- **tRPC を第一選択**: `apps/web/src/trpc` を拡張し、Web とバックエンドの契約を型安全に維持します。
- **Python API と連携する場合**:
  - tRPC の caller から Python 側のルータを呼び出すアダプタを `packages/contracts` に配置
  - REST/GraphQL を利用するケースは OpenAPI 仕様を生成し、型を `packages/contracts` に書き出す
- **認証・認可**:
  - NextAuth を統合ポイントとし、Prisma モデルで RBAC/マルチテナントを表現
  - 認可ポリシーは `packages/lib/auth` に配置し、UI からはフック経由で参照

## データベース / Prisma
- `prisma/schema.prisma` を唯一のソースとし、命名規約（PascalCase モデル・camelCase フィールド）を維持
- ID は `cuid2`（ユーザ入力衝突を避ける）を標準とし、UUID を外部連携用にのみ使用
- マイグレーションは `npm run check:migration` で検証し、ブランチごとに 1 migration を原則とする

## ストレージ抽象化
- 現在は Supabase Storage を利用しつつ、`packages/storage` で GoF Facade を提供
- S3/GCS 等の切り替えは Facade 実装の差し替えで完結させる
- バケット命名・アクセスポリシーを `docs/policies/storage.md` に追記予定

## テストと検証
- ユニットテスト: Vitest（`npm run test`）
- コンポーネントテスト: Storybook + Interaction Test（追加した `storybook` ワークフローを使用）
- E2E: Playwright（CI 必須）
- Python 連携テスト: `apps/python-api/test_trpc_integration.js` を CI で実行し、契約破壊を検知

## 今後のTODO
- `packages/ui` などのパッケージ作成とエイリアス適用
- tRPC から Python API へのアダプタ実装
- 認可ポリシーのドキュメント化とユースケース別権限表の作成
