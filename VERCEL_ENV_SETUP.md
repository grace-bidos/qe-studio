# Vercel環境変数設定手順

## 【重要】以下をVercelダッシュボードで設定してください

### 1. Vercelダッシュボードにアクセス
- https://vercel.com/dashboard にアクセス
- `qe-studio` プロジェクトを選択
- `Settings` → `Environment Variables` をクリック

### 2. 環境変数を追加

以下の2つの環境変数を **Production**, **Preview**, **Development** 全てにチェックして追加：

#### AUTH_SECRET
```
AUTH_SECRET
```
**Value:**
```
AbBV0i/23CO7CHQ45fmbcecdvRKFtjuDn7Rikkm/PLY=
```

#### DATABASE_URL  
```
DATABASE_URL
```
**Value:**
```
postgresql://postgres:[実際のパスワード]@db.fhfyuqgogwwibcnetknp.supabase.co:5432/postgres
```

**⚠️ 重要**: `[実際のパスワード]` の部分を、Supabaseプロジェクト作成時に設定したパスワードに置き換えてください。

### 3. 環境変数設定完了後

環境変数設定が完了したら、以下のコマンドで本番環境のマイグレーションを実行します：

```bash
# 1. 最新コードをデプロイ
npx vercel --prod

# 2. Vercel上でマイグレーション実行（パスワード設定後）
npx vercel env pull .env.vercel
DATABASE_URL=$(cat .env.vercel | grep DATABASE_URL | cut -d'=' -f2-) npx prisma migrate deploy
```

### 4. 動作確認

- アプリURL: https://qe-studio-jvh6e7rg7-grace-aqs-projects.vercel.app
- 管理者サインアップ: tadashi240312@gmail.com でアカウント作成
- 管理画面: /admin でユーザー管理

---

## 環境変数設定の確認方法

設定後、Vercel上で環境変数が正しく読み込まれているか確認：

```bash
npx vercel env ls
```

問題がある場合は、デプロイメントログを確認：
```bash
npx vercel logs
```