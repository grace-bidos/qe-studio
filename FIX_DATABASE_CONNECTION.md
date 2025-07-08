# 🔧 DATABASE_URL接続エラーの修正

## 問題の状況
- ✅ Vercel環境変数は設定済み
- ✅ Vercelデプロイは成功
- ❌ DATABASE_URLのパスワードが間違っている可能性

現在のDATABASE_URL:
```
postgresql://postgres:7nlkn7n7.sup@db.fhfyuqgogwwibcnetknp.supabase.co:5432/postgres
```

## 【緊急修正】正しいパスワードを設定

### 1. Supabaseで正しいパスワードを確認

**方法A: Supabaseダッシュボードで確認**
1. https://supabase.com/dashboard → qe-studio プロジェクト
2. Settings → Database
3. Connection parameters → 新しいパスワードを生成 または パスワードをリセット

**方法B: パスワードリセット（推奨）**
1. Supabaseダッシュボード → Settings → Database
2. 「Reset database password」をクリック
3. 新しいパスワードを生成・記録

### 2. Vercel環境変数を正しいパスワードで更新

1. https://vercel.com/dashboard → qe-studio → Settings → Environment Variables
2. `DATABASE_URL` を編集
3. 新しい値:
   ```
   postgresql://postgres:[新しいパスワード]@db.fhfyuqgogwwibcnetknp.supabase.co:5432/postgres
   ```
4. Production, Preview, Development 全てにチェック
5. Save

### 3. 修正後にマイグレーション再実行

```bash
# Vercel環境変数を再取得
npx vercel env pull .env.vercel

# マイグレーション実行
DATABASE_URL=$(cat .env.vercel | grep DATABASE_URL | cut -d'=' -f2-) npx prisma migrate deploy

# または自動スクリプト使用
npm run deploy:production
```

## 【代替案】新しいSupabaseプロジェクト作成

もしパスワードがわからない場合：

1. **新しいSupabaseプロジェクト作成**
   - Project name: `qe-studio-v2`
   - 新しいパスワードを記録

2. **新しいDATABASE_URLを取得**
   - 新しいプロジェクトのConnection parameters

3. **Vercel環境変数更新**
   - 新しいDATABASE_URLで更新

## 確認方法

修正後、以下で接続確認：
```bash
# データベース接続テスト
DATABASE_URL="新しいURL" npx prisma db pull --print

# マイグレーション状態確認
DATABASE_URL="新しいURL" npx prisma migrate status
```

---

**⚠️ 重要**: パスワードが正しく設定されれば、テーブル作成は自動で完了します。手動でのSQL実行は不要です。