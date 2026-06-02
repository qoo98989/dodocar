/**
 * 套用 supabase/schema.sql 到 Supabase 專案
 * 用法: npx tsx scripts/apply-schema.ts
 */
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { config } from 'dotenv'

config({ path: resolve(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ 缺少環境變數')
  process.exit(1)
}

async function main() {
  const sql = readFileSync(resolve(process.cwd(), 'supabase/schema.sql'), 'utf-8')
  console.log('📤 套用 schema...')

  // 使用 PostgREST 的 query endpoint（需先確認專案允許）
  // 改用 Supabase Management 的 SQL endpoint
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`
    },
    body: JSON.stringify({ query: sql })
  })

  if (!res.ok) {
    const text = await res.text()
    console.error('❌ 套用失敗')
    console.error(text)
    console.error('\n👉 請改到 Supabase Dashboard SQL Editor 手動執行 supabase/schema.sql')
    process.exit(1)
  }

  console.log('✅ Schema 已套用')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
