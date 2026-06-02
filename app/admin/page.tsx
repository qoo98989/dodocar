'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type AdminUser = {
  id: string
  email: string
  role: string
  username: string | null
  email_confirmed_at: string | null
  created_at: string
  last_sign_in_at: string | null
}

type Tab = 'users' | 'drivers' | 'orders' | 'settings'

export default function AdminPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [tab, setTab] = useState<Tab>('users')
  const [adminEmail, setAdminEmail] = useState<string>('')

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/')
        return
      }
      if (session.user.user_metadata?.role !== 'admin') {
        setAuthError('您沒有管理者權限')
        setLoading(false)
        return
      }
      if (mounted) setAdminEmail(session.user.email || '')

      // 拉使用者列表
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        if (mounted) setAuthError(j.error || `載入失敗 (${res.status})`)
      } else {
        const j = await res.json()
        if (mounted) setUsers(j.users || [])
      }
      if (mounted) setLoading(false)
    })()
    return () => { mounted = false }
  }, [router])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const stats = {
    total: users.length,
    drivers: users.filter((u) => u.role === 'driver').length,
    dispatchers: users.filter((u) => u.role === 'dispatcher').length,
    pending: users.filter((u) => !u.email_confirmed_at).length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-500 dark:text-zinc-400">載入中...</div>
      </div>
    )
  }

  if (authError) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 max-w-sm w-full text-center border border-zinc-200 dark:border-zinc-800">
          <div className="text-4xl mb-3">🚫</div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">無法存取</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">{authError}</p>
          <button
            onClick={() => router.push('/')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-sm font-medium cursor-pointer"
          >
            回首頁
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950">
      {/* 頂部導覽 */}
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-2xl flex items-center justify-center">
              <span className="text-white text-xl">⚙️</span>
            </div>
            <div>
              <div className="text-lg font-bold text-zinc-900 dark:text-white leading-none">dodocar 後台</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{adminEmail}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
          >
            登出
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* 統計卡片 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="使用者總數" value={stats.total} color="blue" />
          <StatCard label="司機" value={stats.drivers} color="green" />
          <StatCard label="派單者" value={stats.dispatchers} color="purple" />
          <StatCard label="未驗證" value={stats.pending} color="amber" />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto">
          {[
            { id: 'users' as Tab, label: '使用者' },
            { id: 'drivers' as Tab, label: '司機審核' },
            { id: 'orders' as Tab, label: '訂單' },
            { id: 'settings' as Tab, label: '系統設定' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer transition-all ${
                tab === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 內容 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          {tab === 'users' && <UsersTab users={users} />}
          {tab === 'drivers' && <ComingSoon name="司機審核" />}
          {tab === 'orders' && <ComingSoon name="訂單管理" />}
          {tab === 'settings' && <ComingSoon name="系統設定" />}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: number; color: 'blue' | 'green' | 'purple' | 'amber' }) {
  const colorMap = {
    blue: 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400',
    green: 'bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400',
    purple: 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400',
    amber: 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400'
  }
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800">
      <div className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium ${colorMap[color]}`}>{label}</div>
      <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-2">{value}</div>
    </div>
  )
}

function UsersTab({ users }: { users: AdminUser[] }) {
  if (users.length === 0) {
    return <div className="p-8 text-center text-zinc-500 dark:text-zinc-400">尚無使用者</div>
  }
  return (
    <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {users.map((u) => (
        <div key={u.id} className="px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-lg">
            {u.role === 'admin' ? '⚙️' : u.role === 'driver' ? '🚗' : u.role === 'dispatcher' ? '📦' : '👤'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-zinc-900 dark:text-white truncate">
              {u.username || u.email}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {u.role} · {new Date(u.created_at).toLocaleDateString('zh-TW')}
            </div>
          </div>
          {!u.email_confirmed_at && (
            <span className="text-xs px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
              未驗證
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

function ComingSoon({ name }: { name: string }) {
  return (
    <div className="p-12 text-center">
      <div className="text-4xl mb-3">🚧</div>
      <div className="text-sm text-zinc-500 dark:text-zinc-400">{name} 功能開發中</div>
    </div>
  )
}
