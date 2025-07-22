# Vercelデプロイ手順

## 1. データベースの準備

### Supabase（推奨）
1. [Supabase](https://supabase.com)でアカウントを作成
2. 新しいプロジェクトを作成
3. `Settings > Database`からPostgreSQL接続URLを取得

### 他の選択肢
- [Neon](https://neon.tech/)
- [PlanetScale](https://planetscale.com/)
- [Railway](https://railway.app/)

## 2. Vercelでの環境変数設定

Vercelダッシュボードで以下の環境変数を設定：

### 必須項目
```
AUTH_SECRET=          # npx auth secret で生成
DATABASE_URL=         # PostgreSQL接続URL
NEXTAUTH_URL=         # 自動設定されます（通常は不要）
```

### Discord OAuth（任意）
```
AUTH_DISCORD_ID=      # Discordアプリケーション設定から
AUTH_DISCORD_SECRET=  # Discordアプリケーション設定から
```

## 3. Vercelデプロイ

### GitHub連携でのデプロイ（推奨）
1. GitHubリポジトリにプッシュ
2. Vercelダッシュボードで「New Project」
3. GitHubリポジトリを選択
4. 環境変数を設定
5. デプロイ

### CLI でのデプロイ
```bash
npm install -g vercel
vercel login
vercel --prod
```

## 4. データベースマイグレーション

デプロイ後、データベースのセットアップを実行：

```bash
npx prisma migrate deploy
npx prisma generate
```

## 5. 初期設定

1. `https://your-app.vercel.app/auth/signin` にアクセス
2. 管理者（tadashi240312@gmail.com）でサインアップ
3. `https://your-app.vercel.app/admin` で管理画面にアクセス
4. 他のユーザーを承認

## 6. セキュリティ確認

- [ ] 管理者画面（/admin）は tadashi240312@gmail.com のみアクセス可能
- [ ] 新規ユーザーは承認待ち状態で作成される
- [ ] 承認されていないユーザーはアプリケーションにアクセスできない

## トラブルシューティング

### よくある問題
1. **データベース接続エラー**: DATABASE_URLが正しく設定されているか確認
2. **認証エラー**: AUTH_SECRETが設定されているか確認
3. **マイグレーションエラー**: Prismaマイグレーションを実行したか確認

### ログ確認
```bash
vercel logs your-project-name
```