#!/usr/bin/env node

/**
 * 本番環境セットアップスクリプト
 * Supabase + Vercel環境での初期セットアップを自動化
 */

import { execSync } from 'child_process';

console.log('🚀 QE Studio 本番環境セットアップを開始します...\n');

// 1. Prisma マイグレーションの実行
console.log('📦 1. データベースマイグレーション実行中...');
try {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  console.log('✅ マイグレーション完了\n');
} catch (error) {
  console.error('❌ マイグレーションエラー:', error.message);
  process.exit(1);
}

// 2. Prisma Client の生成
console.log('🔧 2. Prisma Client 生成中...');
try {
  execSync('npx prisma generate', { stdio: 'inherit' });
  console.log('✅ Prisma Client 生成完了\n');
} catch (error) {
  console.error('❌ Prisma Client 生成エラー:', error.message);
  process.exit(1);
}

// 3. データベース接続確認
console.log('🔍 3. データベース接続確認中...');
try {
  execSync('npx prisma db pull --print', { stdio: 'inherit' });
  console.log('✅ データベース接続確認完了\n');
} catch (error) {
  console.error('❌ データベース接続エラー:', error.message);
  console.log('💡 DATABASE_URLが正しく設定されているか確認してください');
  process.exit(1);
}

console.log('🎉 セットアップ完了！\n');
console.log('次の手順:');
console.log('1. https://your-app.vercel.app/auth/signin にアクセス');
console.log('2. 管理者（tadashi240312@gmail.com）でサインアップ');
console.log('3. https://your-app.vercel.app/admin で管理画面を確認');
console.log('4. テストユーザーを招待して承認フローをテスト');