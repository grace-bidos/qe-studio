# Vercel GitHub連携設定ガイド

## 現在の状況
- 手動デプロイ完了: https://qe-studio-l60rd76v9-grace-aqs-projects.vercel.app
- パスワード: `sceSCEsce0709demo`

## GitHub自動デプロイの設定方法

1. **Vercelダッシュボードにアクセス**
   - https://vercel.com/dashboard にログイン
   - プロジェクト `qe-studio` を選択

2. **Git連携を設定**
   - Settings → Git に移動
   - "Connect Git Repository" をクリック
   - GitHub を選択
   - リポジトリ `Grac11111aq/qe-studio` を選択

3. **デプロイ設定**
   - Production Branch: `main`
   - Auto-deploy: Enabled

## 手動デプロイコマンド（GitHub連携が無い場合）

```bash
# 本番環境へデプロイ
vercel --prod

# プレビューデプロイ
vercel
```

## 環境変数の確認

設定済みの環境変数:
- `DEMO_PASSWORD`: sceSCEsce0709demo
- `DEMO_SESSION_TOKEN`: qe-studio-demo-session-2025

確認コマンド:
```bash
vercel env ls production
```