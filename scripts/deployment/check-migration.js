#!/usr/bin/env node

/**
 * マイグレーション確認スクリプト
 * 本番環境適用前にマイグレーション内容を確認
 */

import { execSync } from 'child_process';

console.log('🔍 マイグレーション内容確認中...\n');

try {
  // 空のデータベースから現在のスキーマまでの差分を生成
  console.log('📋 適用されるSQL:');
  console.log('=====================================');
  
  const migrationSql = execSync(
    'npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script',
    { encoding: 'utf8' }
  );
  
  console.log(migrationSql);
  console.log('=====================================\n');
  
  console.log('✅ 上記のSQLが本番データベースに適用されます');
  console.log('💡 問題がなければ `npm run setup:production` を実行してください');
  
} catch (error) {
  console.error('❌ マイグレーション確認エラー:', error.message);
  process.exit(1);
}