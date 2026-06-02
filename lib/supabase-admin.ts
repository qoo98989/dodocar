import { createClient } from '@supabase/supabase-js'

/**
 * 伺服器端專用的 Supabase client，使用 service role key。
 * 千萬不要在前端 import 這個檔案！
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: { autoRefreshToken: false, persistSession: false }
  }
)
