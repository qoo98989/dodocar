/**
 * 建立管理者帳號
 * 用法: npx tsx scripts/create-admin.ts
 *
 * 管理者帳號規則：
 *  - 使用者輸入帳號 `9x69x6` 會被前端轉換成 email `9x69x6@dodocar.local`
 *  - 預先驗證 email（不需收信）
 *  - role: 'admin'
 */
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { resolve } from 'path'

// 載入 .env.local
config({ path: resolve(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const adminUsername = process.env.ADMIN_USERNAME!
const adminPassword = process.env.ADMIN_PASSWORD!

if (!supabaseUrl || !serviceRoleKey || !adminUsername || !adminPassword) {
  console.error('❌ 環境變數不完整，請檢查 .env.local')
  process.exit(1)
}

const adminEmail = `${adminUsername}@dodocar.local`

// 使用 service role 建立 admin client（可繞過 RLS）
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

async function main() {
  console.log(`🔍 檢查管理者帳號是否存在: ${adminEmail}`)

  // 先檢查是否已存在
  const { data: existing } = await supabase.auth.admin.listUsers()
  const found = existing?.users.find((u) => u.email === adminEmail)

  if (found) {
    console.log(`⚠️  帳號已存在 (id: ${found.id})`)
    console.log('🔄 更新密碼與 metadata...')

    const { error } = await supabase.auth.admin.updateUserById(found.id, {
      password: adminPassword,
      email_confirm: true,
      user_metadata: { role: 'admin', username: adminUsername }
    })

    if (error) {
      console.error('❌ 更新失敗:', error.message)
      process.exit(1)
    }

    console.log('✅ 管理者帳號已更新')
    return
  }

  console.log('➕ 建立新管理者帳號...')

  const { data, error } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true, // 預先驗證，不需收信
    user_metadata: { role: 'admin', username: adminUsername }
  })

  if (error) {
    console.error('❌ 建立失敗:', error.message)
    process.exit(1)
  }

  console.log('✅ 管理者帳號建立成功')
  console.log(`   Email: ${adminEmail}`)
  console.log(`   User ID: ${data.user.id}`)
  console.log(`   登入時請輸入帳號: ${adminUsername}`)
}

main().catch((err) => {
  console.error('❌ 錯誤:', err)
  process.exit(1)
})
