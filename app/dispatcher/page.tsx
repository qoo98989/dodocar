'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Order = {
  id: string
  service_type: 'passenger' | 'parcel'
  pickup_address: string
  dropoff_address: string
  status: string
  estimated_fare: number | null
  distance_meters: number | null
  created_at: string
}

const statusLabel: Record<string, { label: string; color: string }> = {
  pending: { label: '等待接單', color: 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400' },
  accepted: { label: '已接單', color: 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400' },
  in_progress: { label: '進行中', color: 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400' },
  completed: { label: '已完成', color: 'bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400' },
  cancelled: { label: '已取消', color: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400' }
}

export default function DispatcherPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/')
        return
      }
      const { data, error } = await supabase
        .from('orders')
        .select('id, service_type, pickup_address, dropoff_address, status, estimated_fare, distance_meters, created_at')
        .order('created_at', { ascending: false })
        .limit(50)

      if (mounted) {
        if (!error && data) setOrders(data)
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [router])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 pb-24">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-2xl flex items-center justify-center">
              <span className="text-white text-xl">📦</span>
            </div>
            <span className="text-lg font-bold text-zinc-900 dark:text-white">派單者</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-zinc-500 hover:text-red-600 cursor-pointer"
          >
            登出
          </button>
        </div>
      </nav>

      <div className="max-w-md mx-auto px-4 py-6">
        <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-3">我的訂單</h2>

        {loading ? (
          <div className="text-center text-sm text-zinc-500 py-8">載入中...</div>
        ) : orders.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-8 text-center border border-zinc-200 dark:border-zinc-800">
            <div className="text-4xl mb-2">📭</div>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">尚無訂單</p>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">點下方按鈕建立第一筆訂單</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const s = statusLabel[o.status] || statusLabel.pending
              return (
                <div
                  key={o.id}
                  className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-base">
                      {o.service_type === 'parcel' ? '📦 包裹' : '🧍 接送'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-md ${s.color}`}>{s.label}</span>
                  </div>
                  <div className="text-sm text-zinc-700 dark:text-zinc-300 space-y-1">
                    <div className="flex gap-2">
                      <span className="text-red-500">🅰️</span>
                      <span className="truncate">{o.pickup_address}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500">🅱️</span>
                      <span className="truncate">{o.dropoff_address}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                    <span>
                      {o.distance_meters ? `${(o.distance_meters / 1000).toFixed(1)} km` : ''}
                    </span>
                    {o.estimated_fare && (
                      <span className="text-blue-600 dark:text-blue-500 font-semibold">${o.estimated_fare}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 浮動建立訂單按鈕 */}
      <div className="fixed bottom-6 left-0 right-0 max-w-md mx-auto px-4 z-20">
        <button
          type="button"
          onClick={() => router.push('/dispatcher/new')}
          className="w-full py-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-2xl font-medium text-base shadow-xl cursor-pointer flex items-center justify-center gap-2"
        >
          <span className="text-xl">+</span>
          建立訂單
        </button>
      </div>
    </div>
  )
}
