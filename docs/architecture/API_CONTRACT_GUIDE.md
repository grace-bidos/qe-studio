# API 契約 & バックエンド連携ガイド

## 目的
Next.js（TypeScript）と Python API 間の通信仕様、スキーマ管理、テスト戦略を統一するためのガイドラインです。

## 契約の管理場所
- **型定義**: 共有 DTO / スキーマは `packages/contracts` に配置し、TypeScript と Python で共通利用できるよう JSON Schema または Protocol Buffers を生成します。
- **tRPC ルータ**: `apps/web/src/server/api` に置き、コアルータ（`root.ts`）からのみエクスポートします。Python 側へ委譲する場合はアダプタを `packages/contracts/adapters/python.ts` に追加。
- **OpenAPI**: REST エンドポイントを保持する場合、`packages/contracts/openapi` に `yaml` を格納し、`tools/scripts/generate-openapi-types.ts` で TypeScript 型を生成します。

## データフロー
1. UI（RSC/Client）→ `@contracts` から型を import
2. tRPC Caller or REST Client → アダプタ経由で Python API 呼び出し
3. Python API → Pydantic or dataclasses で同じ JSON Schema を利用
4. レスポンス → `superjson` でシリアライズし Next 側で hydrate

## Python API との連携
- Python 側は FastAPI ベース（`apps/python-api/routers/*`）を維持しつつ、`apps/python-api/services/contracts.py` にシリアライズ層を集約します。
- tRPC からの呼び出しは HTTP 経由を基本とし、同期的な処理が難しい場合のみキュー（Celery / RQ）を導入。
- エラーハンドリングは共通の `ErrorShape`（`code`, `message`, `details`）を定義し、UI 層に例外をそのまま伝播させない。

## 認証・認可
- リクエストヘッダに `x-user-id`, `x-tenant-id` を付与し、Python API 側で検証。
- サービス間共有シークレットは環境変数管理ガイドに従い、`@t3-oss/env-nextjs` で定義したキーを利用。
- マルチテナント対応が必要な API は `tenant_id` を必須パラメータとすることを基本とし、DB クエリは Prisma / SQL でスコープする。

## テスト戦略
- **契約テスト**: `apps/python-api/test_trpc_integration.js` を Storybook CI と同じパイプラインで実行。スキーマ変更時はこのテストで破壊検知します。
- **Schema Drift 防止**: Prisma Migration 後は `packages/contracts` の型生成を更新し、Pull Request で差分を確認。
- **モック**: UI 単体テストでは MSW を利用し、`packages/contracts/mocks` のビルダ関数を通じてダミーデータを生成。

## 変更フロー
1. 仕様変更の Issue を作成し、`Design → Implement → Verify` の 3 ステップで進行
2. `packages/contracts` に変更を加えたら `docs/architecture/API_CHANGELOG.md` に記録
3. Backward Compatibility が保てない場合は API バージョンを `v{major}` で切り替え
4. 変更は Storybook Docs と API Docs の両方に反映すること

## TODO
- `packages/contracts` の初期スケルトン作成
- OpenAPI 生成スクリプトの実装
- MSW モックの共通化ユーティリティ整備
