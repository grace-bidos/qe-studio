# Supabase セットアップ手順

## 1. Supabaseアカウント作成

1. https://supabase.com にアクセス
2. 「Start your project」をクリック  
3. GitHubアカウントでサインアップ（推奨）

## 2. 新しいプロジェクト作成

1. 「New project」をクリック
2. **Project name**: `qe-studio`
3. **Database Password**: 強力なパスワードを設定（記録必須）
4. **Region**: `Northeast Asia (Tokyo)` 
5. 「Create new project」をクリック

## 3. データベース接続情報取得

1. プロジェクト作成完了まで2-3分待機
2. 左メニュー「Settings」→「Database」
3. 「Connection parameters」の「URI」をコピー
4. フォーマット: `postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres`

## 4. Vercel環境変数設定

Vercelダッシュボードで以下を設定：

```
AUTH_SECRET=生成済みのシークレット
DATABASE_URL=SupabaseのPostgreSQL URI  
```

## 5. マイグレーション実行

```bash
# ローカルでのマイグレーション確認
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script

# 本番デプロイ後にマイグレーション実行
npx prisma migrate deploy
```

## 6. 動作確認

1. https://your-app.vercel.app/auth/signin
2. 管理者（tadashi240312@gmail.com）でサインアップ
3. https://your-app.vercel.app/admin で管理画面確認

## セキュリティ設定

### Row Level Security (RLS) 設定（推奨）

Supabaseダッシュボードで以下のSQLを実行：

```sql
-- Row Level Security を有効化
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Post" ENABLE ROW LEVEL SECURITY;

-- 管理者のみアクセス可能なポリシー
CREATE POLICY "Admin only access" ON "User"
  FOR ALL USING (current_user = 'postgres');

CREATE POLICY "Admin only access" ON "Account"  
  FOR ALL USING (current_user = 'postgres');

CREATE POLICY "Admin only access" ON "Session"
  FOR ALL USING (current_user = 'postgres');

CREATE POLICY "Admin only access" ON "Post"
  FOR ALL USING (current_user = 'postgres');
```

注意: アプリケーションレベルでの認証・認可も実装済みですが、データベースレベルでの保護も追加できます。