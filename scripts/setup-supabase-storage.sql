-- Supabase Storage設定スクリプト
-- QE Studioプロジェクト用のStorageバケットとRLSポリシーを設定

-- 1. qe-filesバケットの作成
INSERT INTO storage.buckets (id, name, public)
VALUES ('qe-files', 'qe-files', false);

-- 2. RLSポリシーの設定

-- 2.1 認証済みユーザーが自分のファイルをアップロードできる
CREATE POLICY "Users can upload their own files" ON storage.objects
FOR INSERT WITH CHECK (
  auth.uid()::text = (storage.foldername(name))[1]
  AND bucket_id = 'qe-files'
);

-- 2.2 認証済みユーザーが自分のファイルを表示できる
CREATE POLICY "Users can view their own files" ON storage.objects
FOR SELECT USING (
  auth.uid()::text = (storage.foldername(name))[1]
  AND bucket_id = 'qe-files'
);

-- 2.3 認証済みユーザーが自分のファイルを更新できる
CREATE POLICY "Users can update their own files" ON storage.objects
FOR UPDATE USING (
  auth.uid()::text = (storage.foldername(name))[1]
  AND bucket_id = 'qe-files'
)
WITH CHECK (
  auth.uid()::text = (storage.foldername(name))[1]
  AND bucket_id = 'qe-files'
);

-- 2.4 認証済みユーザーが自分のファイルを削除できる
CREATE POLICY "Users can delete their own files" ON storage.objects
FOR DELETE USING (
  auth.uid()::text = (storage.foldername(name))[1]
  AND bucket_id = 'qe-files'
);

-- 3. ファイルサイズ制限（100MB）
CREATE POLICY "File size limit" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'qe-files' 
  AND octet_length(decode(encode(storage.get_file(bucket_id, name), 'base64'), 'base64')) < 104857600
);

-- 4. ファイル拡張子制限（Quantum Espressoファイル形式）
CREATE POLICY "File type restrictions" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'qe-files' 
  AND (
    name ~* '\.(in|out|inp|qe|cif|xyz|xsf|dat|txt|xml|json)$'
  )
);