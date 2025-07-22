import { createBrowserClient } from '@supabase/ssr'
import { env } from '~/env'

// クライアント側のSupabaseクライアント
export const createClient = () => {
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export type Database = {
  public: {
    Tables: {
      qe_files: {
        Row: {
          id: string
          user_id: string
          filename: string
          file_type: 'input' | 'output' | 'structure'
          file_path: string
          content_hash: string
          metadata: any
          upload_date: string
          file_size: number
        }
        Insert: {
          id?: string
          user_id: string
          filename: string
          file_type: 'input' | 'output' | 'structure'
          file_path: string
          content_hash: string
          metadata?: any
          upload_date?: string
          file_size: number
        }
        Update: {
          id?: string
          user_id?: string
          filename?: string
          file_type?: 'input' | 'output' | 'structure'
          file_path?: string
          content_hash?: string
          metadata?: any
          upload_date?: string
          file_size?: number
        }
      }
      calculations: {
        Row: {
          id: string
          user_id: string
          input_file_id: string
          output_file_id: string | null
          calculation_type: 'scf' | 'bands' | 'dos' | 'relax' | 'vc-relax' | 'md'
          status: 'queued' | 'running' | 'completed' | 'failed'
          start_time: string | null
          end_time: string | null
          error_message: string | null
          parameters: any
          results: any
        }
        Insert: {
          id?: string
          user_id: string
          input_file_id: string
          output_file_id?: string | null
          calculation_type: 'scf' | 'bands' | 'dos' | 'relax' | 'vc-relax' | 'md'
          status?: 'queued' | 'running' | 'completed' | 'failed'
          start_time?: string | null
          end_time?: string | null
          error_message?: string | null
          parameters?: any
          results?: any
        }
        Update: {
          id?: string
          user_id?: string
          input_file_id?: string
          output_file_id?: string | null
          calculation_type?: 'scf' | 'bands' | 'dos' | 'relax' | 'vc-relax' | 'md'
          status?: 'queued' | 'running' | 'completed' | 'failed'
          start_time?: string | null
          end_time?: string | null
          error_message?: string | null
          parameters?: any
          results?: any
        }
      }
    }
  }
}