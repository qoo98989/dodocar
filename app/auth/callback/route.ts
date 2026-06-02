import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * Email 驗證連結的 callback。
 * Supabase 預設會把 code 放在 query string，
 * 我們交換成 session 後導到「驗證成功」頁。
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/welcome'

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    await supabase.auth.exchangeCodeForSession(code)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
