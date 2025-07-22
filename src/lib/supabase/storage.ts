import { createClient as createBrowserClient } from './client'
import { createClient as createServerClient } from './server'

export const QE_FILES_BUCKET = 'qe-files'

// ファイルアップロード機能
export const uploadQEFile = async (
  file: File,
  userId: string,
  fileType: 'input' | 'output' | 'structure'
) => {
  const supabase = createBrowserClient()
  
  // ファイルパスを生成（ユーザーID/タイプ/ファイル名）
  const filePath = `${userId}/${fileType}/${Date.now()}_${file.name}`
  
  // ファイルをStorageにアップロード
  const { data, error } = await supabase.storage
    .from(QE_FILES_BUCKET)
    .upload(filePath, file)

  if (error) {
    throw error
  }

  return {
    path: data.path,
    fullPath: data.fullPath,
  }
}

// ファイル削除機能
export const deleteQEFile = async (filePath: string) => {
  const supabase = createBrowserClient()
  
  const { error } = await supabase.storage
    .from(QE_FILES_BUCKET)
    .remove([filePath])

  if (error) {
    throw error
  }
}

// 署名付きURLの生成
export const getSignedUrl = async (filePath: string, expiresIn = 3600) => {
  const supabase = await createServerClient()
  
  const { data, error } = await supabase.storage
    .from(QE_FILES_BUCKET)
    .createSignedUrl(filePath, expiresIn)

  if (error) {
    throw error
  }

  return data.signedUrl
}

// ファイルの一覧取得
export const listUserFiles = async (
  userId: string, 
  fileType?: 'input' | 'output' | 'structure'
) => {
  const supabase = await createServerClient()
  
  const prefix = fileType ? `${userId}/${fileType}/` : `${userId}/`
  
  const { data, error } = await supabase.storage
    .from(QE_FILES_BUCKET)
    .list(prefix, {
      limit: 100,
      sortBy: { column: 'created_at', order: 'desc' }
    })

  if (error) {
    throw error
  }

  return data
}

// ファイル情報の取得
export const getFileInfo = async (filePath: string) => {
  const supabase = await createServerClient()
  
  const { data, error } = await supabase.storage
    .from(QE_FILES_BUCKET)
    .list(filePath.split('/').slice(0, -1).join('/'), {
      search: filePath.split('/').pop()
    })

  if (error) {
    throw error
  }

  return data[0]
}