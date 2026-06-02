'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function WelcomePage() {
  const router = useRouter()
  const [email, setEmail] = useState<string>('')
  const [role, setRole] = useState<string>('')
  const [countdown, setCountdown] = useState(5)

  // 依角色決定下一個頁面
  const nextPath =
    role === 'admin'
      ? '/admin'
      : role === 'dispatcher'
      ? '/dispatcher'
      : role === 'driver'
      ? '/driver'
      : '/'

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setEmail(data.user.email || '')
        setRole((data.user.user_metadata?.role as string) || '')
      }
    })
  }, [])

  // 5 秒後自動導向
  useEffect(() => {
    if (countdown === 0) {
      router.push(nextPath)
      return
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown, router, nextPath])

  const roleLabel =
    role === 'admin' ? '管理者' : role === 'dispatcher' ? '派單者' : role === 'driver' ? '司機' : '使用者'

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex items-center justify-center px-4">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl p-10 max-w-md w-full text-center border border-zinc-200 dark:border-zinc-800">
        {/* 成功動畫圖示 */}
        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 bg-green-100 dark:bg-green-950 rounded-full animate-ping opacity-30" />
          <div className="relative w-20 h-20 bg-green-500 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="3"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">
          驗證成功！
        </h1>
        <p className="text-zinc-600 dark:text-zinc-300 text-base mb-1">
          歡迎加入 <span className="text-blue-600 dark:text-blue-500 font-semibold">dodocar</span>
        </p>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
          您現在可以開始使用 dodocar 了
        </p>

        {email && (
          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-2xl px-4 py-3 mb-6">
            <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">已驗證帳號</div>
            <div className="text-sm font-medium text-zinc-900 dark:text-white truncate">{email}</div>
            {role && (
              <div className="inline-block mt-2 px-3 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full text-xs">
                {roleLabel}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => router.push(nextPath)}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-2xl font-medium text-sm transition-colors cursor-pointer"
        >
          開始使用（{countdown} 秒後自動進入）
        </button>

        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-6">
          感謝您加入 dodocar 自助接單整合平台
        </p>
      </div>
    </div>
  )
}
