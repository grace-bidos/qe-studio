# Vercel環境変数設定ガイド

デモ認証機能を本番環境で動作させるために、以下の環境変数をVercelに設定する必要があります。

## 必要な環境変数

1. **DEMO_PASSWORD**
   - 値: `sceSCEsce0709demo`
   - デモアクセス用のパスワード

2. **DEMO_SESSION_TOKEN**
   - 値: `qe-studio-demo-session-2025` (または任意のランダムな文字列)
   - セッション管理用のトークン

## 設定方法

### 方法1: Vercelダッシュボードから設定

1. [Vercel Dashboard](https://vercel.com/dashboard) にアクセス
2. プロジェクト `qe-studio` を選択
3. Settings → Environment Variables に移動
4. 以下を追加:
   - Name: `DEMO_PASSWORD`, Value: `sceSCEsce0709demo`, Environment: Production
   - Name: `DEMO_SESSION_TOKEN`, Value: `qe-studio-demo-session-2025`, Environment: Production

### 方法2: Vercel CLIから設定

```bash
echo "sceSCEsce0709demo" | vercel env add DEMO_PASSWORD production
echo "qe-studio-demo-session-2025" | vercel env add DEMO_SESSION_TOKEN production
```

## 確認方法

環境変数が正しく設定されているか確認:
```bash
vercel env ls production
```

## 再デプロイ

環境変数を設定した後、再デプロイが必要な場合:
```bash
vercel --prod
```