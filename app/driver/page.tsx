'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import RouteMap, { RouteInfo } from '@/components/RouteMap'

export default function DriverPage() {
  const router = useRouter()
  const [isOnline, setIsOnline] = useState(false)
  const [loading, setLoading] = useState(true)
  const [currentOrder, setCurrentOrder] = useState<any>(null)
  const [pendingOrders, setPendingOrders] = useState<any[]>([])
  const [acceptingId, setAcceptingId] = useState<string | null>(null)

  const fetchPendingOrders = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(20)

    if (!error && data) {
      setPendingOrders(data)
    }
  }

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/')
        return
      }

      // 該取用戶狀態（使用 user_metadata）
      const online = session.user.user_metadata?.is_online ?? false
      setIsOnline(online)

      // 查詢目前接的訂單
      const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .eq('driver_id', session.user.id)
        .in('status', ['accepted', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(1)

      if (orders && orders.length > 0) {
        setCurrentOrder(orders[0])
      }

      // 取得待接訂單
      await fetchPendingOrders()

      setLoading(false)
    }
    checkSession()
  }, [router])

  const toggleOnline = async () => {
    const newStatus = !isOnline
    setIsOnline(newStatus)

    const { error } = await supabase.auth.updateUser({
      data: { is_online: newStatus }
    })

    if (error) {
      alert('狀態更新失敗')
      setIsOnline(!newStatus)
    }
  }

  const handleAcceptOrder = async (orderId: string) => {
    if (!isOnline) {
      alert('請先上線才能接單')
      return
    }

    setAcceptingId(orderId)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error, data } = await supabase
      .from('orders')
      .update({
        driver_id: user.id,
        status: 'accepted'
      })
      .eq('id', orderId)
      .eq('status', 'pending')
      .select()
      .single()

    setAcceptingId(null)

    if (error || !data) {
      alert('接單失敗：' + (error?.message || '該訂單已被接走'))
      await fetchPendingOrders()
      return
    }

    // 即時更新 UI：移除已接訂單，設為目前接單
    setPendingOrders(prev => prev.filter(o => o.id !== orderId))
    setCurrentOrder(data)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-500">載入中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950">
      <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-2xl flex items-center justify-center">
              <span className="text-white text-xl">🚗</span>
            </div>
            <span className="text-lg font-bold text-zinc-900 dark:text-white">司機</span>
          </div>
          <button onClick={handleLogout} className="text-sm text-zinc-500 hover:text-red-600 cursor-pointer">
            登出
          </button>
        </div>
      </nav>

      <div className="max-w-md mx-auto px-4 py-6">
        {/* 狀態卡片 - 精簡版 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-3xl">{isOnline ? '🟢' : '⚪'}</div>
            <div>
              <div className="font-semibold text-zinc-900 dark:text-white">
                {isOnline ? '已上線' : '已下線'}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                {isOnline ? '正在接受訂單' : '不接受新訂單'}
              </div>
            </div>
          </div>
          <button
            onClick={toggleOnline}
            className={`px-6 py-2 rounded-xl text-sm font-medium transition-all active:scale-[0.985] ${
              isOnline
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            {isOnline ? '下線' : '上線'}
          </button>
        </div>

        {/* 目前接單 */}
        {currentOrder ? (
          <div className="mt-2">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400">目前接單</div>
              <div className="text-xs px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                {currentOrder.status === 'accepted' ? '已接單' : '進行中'}
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="text-sm">
                  <div className="text-zinc-500">取件</div>
                  <div className="font-medium text-zinc-900 dark:text-white mt-0.5 line-clamp-2">
                    {currentOrder.pickup_address}
                  </div>
                </div>
                <div className="my-3 border-l-2 border-zinc-300 dark:border-zinc-700 ml-1.5 h-4"></div>
                <div className="text-sm">
                  <div className="text-zinc-500">送達</div>
                  <div className="font-medium text-zinc-900 dark:text-white mt-0.5 line-clamp-2">
                    {currentOrder.dropoff_address}
                  </div>
                </div>
              </div>

              {/* 地圖 */}
              <div className="p-3">
                <RouteMap
                  pickup={{
                    address: currentOrder.pickup_address,
                    lat: currentOrder.pickup_lat,
                    lng: currentOrder.pickup_lng,
                    placeId: currentOrder.pickup_place_id
                  }}
                  dropoff={{
                    address: currentOrder.dropoff_address,
                    lat: currentOrder.dropoff_lat,
                    lng: currentOrder.dropoff_lng,
                    placeId: currentOrder.dropoff_place_id
                  }}
                  height="260px"
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* 可接訂單列表 */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              待接訂單 ({pendingOrders.length})
            </div>
            {!isOnline && (
              <span className="text-xs text-amber-600 dark:text-amber-400">需上線才能接單</span>
            )}
          </div>

          {pendingOrders.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-8 text-center border border-zinc-200 dark:border-zinc-800">
              <div className="text-4xl mb-3">📦</div>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">目前沒有待接訂單</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-base">
                      {order.service_type === 'parcel' ? '📦 包裹' : '🧍 接送'}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                      等待接單
                    </span>
                  </div>

                  <div className="text-sm text-zinc-700 dark:text-zinc-300 space-y-1 mb-3">
                    <div className="flex gap-2">
                      <span className="text-red-500">🅰️</span>
                      <span className="truncate">{order.pickup_address}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="text-green-500">🅱️</span>
                      <span className="truncate">{order.dropoff_address}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <div className="text-sm">
                      {order.estimated_fare && (
                        <span className="text-blue-600 dark:text-blue-500 font-semibold">
                          ${order.estimated_fare}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleAcceptOrder(order.id)}
                      disabled={acceptingId === order.id || !isOnline}
                      className="px-6 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-zinc-300 disabled:text-zinc-500 text-white text-sm rounded-xl font-medium transition-colors"
                    >
                      {acceptingId === order.id ? '接單中...' : '接單'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
