#!/bin/bash

# Vercelデプロイ + Supabaseマイグレーション自動実行スクリプト

echo "🚀 Vercel本番デプロイ + データベースマイグレーションを開始します..."

# 1. 最新コードをVercelにデプロイ
echo "📦 1. Vercelに最新コードをデプロイ中..."
npx vercel --prod

if [ $? -ne 0 ]; then
    echo "❌ Vercelデプロイに失敗しました"
    exit 1
fi

echo "✅ Vercelデプロイ完了"

# 2. Vercelの環境変数を取得
echo "🔧 2. Vercel環境変数を取得中..."
npx vercel env pull .env.vercel

if [ $? -ne 0 ]; then
    echo "❌ 環境変数の取得に失敗しました"
    echo "💡 Vercel環境変数が正しく設定されているか確認してください"
    exit 1
fi

# 3. データベースマイグレーション実行
echo "🗄️ 3. データベースマイグレーション実行中..."

# .env.vercelからDATABASE_URLを読み込み
export $(cat .env.vercel | grep DATABASE_URL | xargs)

if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URLが見つかりません"
    echo "💡 Vercel環境変数でDATABASE_URLが設定されているか確認してください"
    exit 1
fi

npx prisma migrate deploy

if [ $? -ne 0 ]; then
    echo "❌ データベースマイグレーションに失敗しました"
    echo "💡 DATABASE_URLが正しいか、Supabaseプロジェクトがアクセス可能か確認してください"
    exit 1
fi

echo "✅ データベースマイグレーション完了"

# 4. Prisma Client生成
echo "🔧 4. Prisma Client生成中..."
npx prisma generate

echo "✅ Prisma Client生成完了"

# 5. 接続確認
echo "🔍 5. データベース接続確認中..."
npx prisma db pull --print > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo "✅ データベース接続確認完了"
else
    echo "⚠️ データベース接続に問題がある可能性があります"
fi

# 完了メッセージ
echo ""
echo "🎉 セットアップ完了！"
echo ""
echo "📱 アプリケーションURL:"
echo "   https://qe-studio-grace-aqs-projects.vercel.app"
echo ""
echo "👤 管理者アカウント作成:"
echo "   1. /auth/signin にアクセス"
echo "   2. tadashi240312@gmail.com でサインアップ"
echo "   3. /admin で管理画面にアクセス"
echo ""
echo "🧪 テスト手順:"
echo "   1. 別のメールアドレスでテストユーザー作成"
echo "   2. 管理画面でユーザー承認"
echo "   3. 承認されたユーザーでアプリアクセス確認"

# 一時ファイル削除
rm -f .env.vercel