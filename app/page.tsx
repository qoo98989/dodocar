'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { User } from '@supabase/supabase-js'

type Role = 'dispatcher' | 'driver'

// 判斷是否為 email 格式
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

// 帳號名 → email 轉換（用於管理者帳號）
const toEmail = (input: string) => {
  const trimmed = input.trim()
  return isEmail(trimmed) ? trimmed : `${trimmed}@dodocar.local`
}

export default function AuthPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login')
  const [identifier, setIdentifier] = useState('') // email 或帳號名
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('driver')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'error' | 'success' | 'info'>('info')
  const [darkMode, setDarkMode] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  // 初始化 dark mode
  useEffect(() => {
    const isDark = localStorage.getItem('darkMode') === 'true' || 
                   (!('darkMode' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setDarkMode(isDark)
    if (isDark) document.documentElement.classList.add('dark')
  }, [])

  const toggleDarkMode = () => {
    const newMode = !darkMode
    setDarkMode(newMode)
    localStorage.setItem('darkMode', newMode.toString())
    if (newMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  // 檢查登入狀態
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleLogin = async () => {
    setLoading(true)
    setMessage('')
    const loginEmail = toEmail(identifier)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password
    })
    if (error) {
      // Email 未驗證的友善訊息
      if (error.message.toLowerCase().includes('email not confirmed')) {
        setMessage('這個 Email 還未驗證，請到信箱點驗證連結')
      } else {
        setMessage(error.message)
      }
      setMessageType('error')
      setLoading(false)
      return
    }
    // 依角色導向
    const userRole = data.user?.user_metadata?.role
    setLoading(false)
    if (userRole === 'admin') router.push('/admin')
    else if (userRole === 'dispatcher') router.push('/dispatcher')
    else if (userRole === 'driver') router.push('/driver')
  }

  const handleRegister = async () => {
    setLoading(true)
    setMessage('')

    if (!isEmail(identifier)) {
      setMessage('註冊請輸入有效的 Email 格式')
      setMessageType('error')
      setLoading(false)
      return
    }

    const { error } = await supabase.auth.signUp({
      email: identifier,
      password,
      options: {
        data: { role },
        emailRedirectTo: `${window.location.origin}/auth/callback`
      }
    })
    if (error) {
      setMessage(error.message)
      setMessageType('error')
    } else {
      setRegisteredEmail(identifier)
      setMessage(`註冊成功！驗證信已寄出到 ${identifier}`)
      setMessageType('success')
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setIdentifier('')
    setPassword('')
    setMessage('')
    setRegisteredEmail(null)
  }

  // 登入後自動導向到角色頁面
  useEffect(() => {
    if (!user) return
    const userRole = user.user_metadata?.role
    if (userRole === 'admin') router.push('/admin')
    else if (userRole === 'dispatcher') router.push('/dispatcher')
    else if (userRole === 'driver') router.push('/driver')
  }, [user, router])

  // 已登入畫面
  if (user) {
    const userRole = user.user_metadata?.role as Role || 'unknown'

    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950">
        <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-600 rounded-2xl flex items-center justify-center">
                <span className="text-white text-2xl">🚗</span>
              </div>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-500">dodocar</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => { console.log('Dark mode toggled'); toggleDarkMode() }}
                className="text-xl w-9 h-9 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
              >
                {darkMode ? '☀️' : '🌙'}
              </button>
              <button onClick={handleLogout} className="text-sm text-zinc-500 hover:text-red-600 dark:text-zinc-400">
                登出
              </button>
            </div>
          </div>
        </nav>

        <div className="max-w-md mx-auto px-4 mt-10">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl p-8 text-center border border-zinc-200 dark:border-zinc-800">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-950 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">👋</span>
            </div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">歡迎回來！</h2>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 text-sm">{user.email}</p>

            <div className="mt-6 inline-flex items-center gap-2 px-4 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 rounded-full text-sm">
              角色：{userRole === 'dispatcher' ? '派單者' : '司機'}
            </div>

            <div className="mt-8 text-xs text-zinc-400 dark:text-zinc-500">
              MVP 測試版本<br />後續功能開發中
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 未登入畫面
  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex flex-col">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-2xl flex items-center justify-center">
              <span className="text-white text-2xl">🚗</span>
            </div>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-500">dodocar</span>
          </div>
          <button
            type="button"
            onClick={() => { console.log('Dark mode toggled'); toggleDarkMode() }}
            className="text-xl w-9 h-9 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      <div className="max-w-md mx-auto w-full px-4 mt-10">
        <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl p-8 border border-zinc-200 dark:border-zinc-800">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-4xl">🚗</span>
            </div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">dodocar</h1>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 text-sm">自助接單整合平台</p>
          </div>

          <div className="flex bg-zinc-100 dark:bg-zinc-800 rounded-2xl p-1 mb-6">
            <button
              type="button"
              onClick={() => { console.log('Tab clicked: login'); setActiveTab('login') }}
              className={`flex-1 py-2.5 rounded-xl font-medium transition-all text-sm cursor-pointer active:scale-[0.985] touch-action-manipulation ${activeTab === 'login' ? 'bg-white dark:bg-zinc-900 shadow text-blue-600 dark:text-blue-500' : 'text-zinc-600 dark:text-zinc-400 active:bg-zinc-200 dark:active:bg-zinc-700'}`}
            >
              登入
            </button>
            <button
              type="button"
              onClick={() => { console.log('Tab clicked: register'); setActiveTab('register') }}
              className={`flex-1 py-2.5 rounded-xl font-medium transition-all text-sm cursor-pointer active:scale-[0.985] touch-action-manipulation ${activeTab === 'register' ? 'bg-white dark:bg-zinc-900 shadow text-blue-600 dark:text-blue-500' : 'text-zinc-600 dark:text-zinc-400 active:bg-zinc-200 dark:active:bg-zinc-700'}`}
            >
              註冊
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {activeTab === 'login' ? 'Email 或帳號' : 'Email'}
              </label>
              <input
                type={activeTab === 'login' ? 'text' : 'email'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete={activeTab === 'login' ? 'username' : 'email'}
                className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-2xl focus:outline-none focus:border-blue-500 text-sm dark:text-white"
                placeholder={activeTab === 'login' ? 'you@example.com' : 'you@example.com'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">密碼</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-2xl focus:outline-none focus:border-blue-500 text-sm dark:text-white"
                placeholder="至少 6 個字元"
              />
            </div>

            {activeTab === 'register' && (
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">選擇角色</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => { console.log('Role: dispatcher'); setRole('dispatcher') }}
                    className={`flex-1 py-3 rounded-2xl border text-sm font-medium transition-all cursor-pointer active:scale-[0.985] ${role === 'dispatcher' ? 'border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'}`}
                  >
                    派單者
                  </button>
                  <button
                    type="button"
                    onClick={() => { console.log('Role: driver'); setRole('driver') }}
                    className={`flex-1 py-3 rounded-2xl border text-sm font-medium transition-all cursor-pointer active:scale-[0.985] ${role === 'driver' ? 'border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'}`}
                  >
                    司機
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => activeTab === 'login' ? handleLogin() : handleRegister()}
              disabled={loading || !identifier || !password}
              className="w-full mt-2 py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-2xl font-medium text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? '處理中...' : activeTab === 'login' ? '登入' : '註冊'}
            </button>

            {message && (
              <div
                className={`text-center text-sm mt-3 px-4 py-2.5 rounded-xl ${
                  messageType === 'error'
                    ? 'bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400'
                    : messageType === 'success'
                    ? 'bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-400'
                    : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {message}
                {registeredEmail && messageType === 'success' && (
                  <div className="text-xs mt-1 opacity-75">未收到信？請檢查垃圾郵件區</div>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-zinc-400 dark:text-zinc-500 mt-8">僅供 dodocar MVP 測試使用</p>
      </div>
    </div>
  )
}
