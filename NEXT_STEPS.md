# 🚀 次のステップ - Supabase本番環境セットアップ

## 現在の状況 ✅
- ✅ Supabaseアカウント・プロジェクト作成済み
- ✅ DATABASE_URL取得済み (`postgresql://postgres:[YOUR-PASSWORD]@db.fhfyuqgogwwibcnetknp.supabase.co:5432/postgres`)
- ✅ 自動デプロイ・マイグレーションスクリプト準備完了

## 【ユーザー作業】Vercel環境変数設定

### 1. Vercelダッシュボードで環境変数設定

**URL**: https://vercel.com/dashboard → `qe-studio` プロジェクト → Settings → Environment Variables

**設定する環境変数**（Production, Preview, Development全てにチェック）:

```
AUTH_SECRET
値: AbBV0i/23CO7CHQ45fmbcecdvRKFtjuDn7Rikkm/PLY=
```

```
DATABASE_URL  
値: postgresql://postgres:[実際のパスワード]@db.fhfyuqgogwwibcnetknp.supabase.co:5432/postgres
```

**⚠️ 重要**: `[実際のパスワード]`をSupabaseで設定した実際のパスワードに置き換える

### 2. 環境変数設定完了後に実行

環境変数設定が完了したら、以下のコマンドを実行してください：

```bash
npm run deploy:production
```

このコマンドが自動実行する内容：
- ✅ Vercelに最新コードをデプロイ
- ✅ Supabaseデータベースにテーブルを自動作成
- ✅ データベース接続確認
- ✅ 本番環境の準備完了

## 【自動実行】セットアップ後の動作確認

### 1. 管理者アカウント作成
- アプリURL: https://qe-studio-grace-aqs-projects.vercel.app/auth/signin
- メールアドレス: `tadashi240312@gmail.com`
- 名前: 任意
- 「登録」をクリック → 自動的に管理者権限が付与

### 2. 管理画面確認
- URL: https://qe-studio-grace-aqs-projects.vercel.app/admin
- 承認待ちユーザー一覧が表示される（初回は空）

### 3. テストユーザーで承認フロー確認
- 別のメールアドレスでテストユーザー作成
- 管理画面で承認
- 承認されたユーザーでアプリアクセス確認

## トラブルシューティング

### エラーが発生した場合
```bash
# デプロイログ確認
npx vercel logs

# 環境変数確認  
npx vercel env ls

# マイグレーション状態確認
npx prisma migrate status
```

### よくある問題
1. **DATABASE_URL接続エラー**: パスワードが正しく設定されているか確認
2. **環境変数エラー**: Vercel環境変数がProduction環境に設定されているか確認
3. **権限エラー**: Supabaseプロジェクトのアクセス権限を確認

---

**環境変数設定が完了したら `npm run deploy:production` を実行してください！**