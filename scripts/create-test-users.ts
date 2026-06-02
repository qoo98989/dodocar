/**
 * 建立測試帳號（派單者 + 司機）
 * 用法: npx tsx scripts/create-test-users.ts
 *
 * 帳號名 → email 轉換：testxxx@dodocar.local
 * 預先驗證 email（不需收信）
 */
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { resolve } from 'path'

config({ path: resolve(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ 環境變數不完整，請檢查 .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

type TestUser = {
  username: string
  password: string
  role: 'dispatcher' | 'driver'
}

const testUsers: TestUser[] = [
  { username: 'test111', password: '558668', role: 'dispatcher' },
  { username: 'test222', password: '558668', role: 'driver' }
]

async function upsertUser(u: TestUser) {
  const email = `${u.username}@dodocar.local`
  console.log(`\n🔍 處理 ${u.username} (${u.role})...`)

  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 200 })
  const found = list?.users.find((x) => x.email === email)

  if (found) {
    console.log(`  ⚠️  已存在，更新中... (id: ${found.id})`)
    const { error } = await supabase.auth.admin.updateUserById(found.id, {
      password: u.password,
      email_confirm: true,
      user_metadata: { role: u.role, username: u.username }
    })
    if (error) {
      console.error(`  ❌ 更新失敗: ${error.message}`)
      return
    }
    console.log(`  ✅ 已更新`)
    return
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: u.password,
    email_confirm: true,
    user_metadata: { role: u.role, username: u.username }
  })

  if (error) {
    console.error(`  ❌ 建立失敗: ${error.message}`)
    return
  }
  console.log(`  ✅ 建立成功 (id: ${data.user.id})`)
  console.log(`     Email: ${email}`)
  console.log(`     登入帳號: ${u.username} / 密碼: ${u.password}`)
}

async function main() {
  for (const u of testUsers) {
    await upsertUser(u)
  }
  console.log('\n🎉 全部完成')
}

main().catch((e) => {
  console.error('❌ 錯誤:', e)
  process.exit(1)
})
