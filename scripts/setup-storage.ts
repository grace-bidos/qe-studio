#!/usr/bin/env node

/**
 * Supabase Storageセットアップスクリプト
 * QE Studioプロジェクト用のStorageバケットを作成
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// 環境変数から設定を読み込み
const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function setupStorage() {
  try {
    console.log('Setting up Supabase Storage...')

    // 1. qe-filesバケットの作成
    console.log('Creating qe-files bucket...')
    const { data: bucket, error: bucketError } = await supabase.storage
      .createBucket('qe-files', {
        public: false,
        allowedMimeTypes: [
          'text/plain',
          'text/xml',
          'application/json',
          'application/octet-stream'
        ],
        fileSizeLimit: 104857600 // 100MB
      })

    if (bucketError && !bucketError.message.includes('already exists')) {
      throw bucketError
    }

    console.log('✓ qe-files bucket created successfully')

    // 2. バケット一覧の確認
    console.log('Verifying bucket creation...')
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      throw listError
    }

    const qeFilesBucket = buckets.find(b => b.name === 'qe-files')
    if (!qeFilesBucket) {
      throw new Error('qe-files bucket not found after creation')
    }

    console.log('✓ qe-files bucket verified')

    // 3. RLSポリシーの設定（SQLファイルを実行）
    console.log('Setting up RLS policies...')
    const sqlScript = readFileSync(
      join(__dirname, 'setup-supabase-storage.sql'), 
      'utf-8'
    )

    // SQLスクリプトを個別のステートメントに分割して実行
    const statements = sqlScript
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && !stmt.startsWith('--'))

    for (const statement of statements) {
      if (statement) {
        const { error } = await supabase.rpc('exec_sql', { sql: statement })
        if (error) {
          console.warn(`Warning: SQL execution failed: ${error.message}`)
          // RLSポリシーの設定は手動で行う必要がある場合があります
        }
      }
    }

    console.log('✓ Storage setup completed successfully!')
    console.log('')
    console.log('Next steps:')
    console.log('1. Verify the bucket exists in your Supabase dashboard')
    console.log('2. Manually apply RLS policies if needed using the SQL in scripts/setup-supabase-storage.sql')
    console.log('3. Test file upload functionality')

  } catch (error) {
    console.error('Error setting up storage:', error)
    process.exit(1)
  }
}

// 実行
setupStorage()