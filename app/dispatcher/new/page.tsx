'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import LocationPicker, { LocationValue } from '@/components/LocationPicker'
import RouteMap, { RouteInfo } from '@/components/RouteMap'

type ServiceType = 'passenger' | 'parcel'

// 高雄市中心（搜尋偏好）
const KAOHSIUNG = { lat: 22.6273, lng: 120.3014 }

export default function NewOrderPage() {
  const router = useRouter()
  const [step, setStep] = useState<'service' | 'details'>('service')
  const [serviceType, setServiceType] = useState<ServiceType | null>(null)
  const [pickup, setPickup] = useState<LocationValue | null>(null)
  const [dropoff, setDropoff] = useState<LocationValue | null>(null)
  const [route, setRoute] = useState<RouteInfo | null>(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 驗證登入
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push('/')
    })
  }, [router])

  // 簡易費率：基本費 70 元 + 每公里 15 元（乘客）或 20 元（包裹）
  const estimatedFare = useMemo(() => {
    if (!route || !serviceType) return null
    const km = route.distanceMeters / 1000
    const perKm = serviceType === 'parcel' ? 20 : 15
    return Math.max(70, Math.round(70 + km * perKm))
  }, [route, serviceType])

  const handleSubmit = async () => {
    if (!serviceType || !pickup || !dropoff) return
    setSubmitting(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/')
      return
    }

    const { error: insertError } = await supabase.from('orders').insert({
      dispatcher_id: user.id,
      service_type: serviceType,
      pickup_address: pickup.address,
      pickup_lat: pickup.lat,
      pickup_lng: pickup.lng,
      pickup_place_id: pickup.placeId,
      dropoff_address: dropoff.address,
      dropoff_lat: dropoff.lat,
      dropoff_lng: dropoff.lng,
      dropoff_place_id: dropoff.placeId,
      distance_meters: route?.distanceMeters,
      duration_seconds: route?.durationSeconds,
      estimated_fare: estimatedFare,
      note: note || null
    })

    setSubmitting(false)
    if (insertError) {
      setError(insertError.message)
      return
    }

    router.push('/dispatcher')
  }

  // ── 步驟 1: 選擇服務類型 ──
  if (step === 'service') {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950">
        <TopBar onBack={() => router.push('/dispatcher')} title="建立訂單" />

        <div className="max-w-md mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">需要什麼服務？</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">請先選擇服務類型</p>
          </div>

          <div className="space-y-3">
            <ServiceCard
              icon="🧍"
              title="接送服務"
              desc="載人從 A 點到 B 點"
              selected={serviceType === 'passenger'}
              onClick={() => setServiceType('passenger')}
            />
            <ServiceCard
              icon="📦"
              title="包裹配送"
              desc="物品代送、文件遞送"
              selected={serviceType === 'parcel'}
              onClick={() => setServiceType('parcel')}
            />
          </div>

          <button
            type="button"
            disabled={!serviceType}
            onClick={() => setStep('details')}
            className="w-full mt-8 py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-2xl font-medium text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            下一步
          </button>
        </div>
      </div>
    )
  }

  // ── 步驟 2: 填寫地址與細節 ──
  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 pb-8">
      <TopBar
        onBack={() => setStep('service')}
        title={serviceType === 'parcel' ? '包裹配送' : '接送服務'}
      />

      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        <LocationPicker
          label="取件地址"
          icon="🅰️"
          placeholder="輸入或搜尋取件地址"
          value={pickup}
          onChange={setPickup}
          bias={KAOHSIUNG}
        />

        <LocationPicker
          label="送達地址"
          icon="🅱️"
          placeholder="輸入或搜尋送達地址"
          value={dropoff}
          onChange={setDropoff}
          bias={KAOHSIUNG}
        />

        <RouteMap
          pickup={pickup}
          dropoff={dropoff}
          onRouteCalculated={setRoute}
          height="280px"
        />

        {route && (
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">距離</div>
                <div className="text-base font-semibold text-zinc-900 dark:text-white mt-0.5">
                  {(route.distanceMeters / 1000).toFixed(1)} km
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">時間</div>
                <div className="text-base font-semibold text-zinc-900 dark:text-white mt-0.5">
                  {Math.round(route.durationSeconds / 60)} 分
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">預估費用</div>
                <div className="text-base font-semibold text-blue-600 dark:text-blue-500 mt-0.5">
                  ${estimatedFare}
                </div>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            備註 <span className="text-zinc-400 text-xs">（選填）</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder={serviceType === 'parcel' ? '例：易碎品、收件人電話 0912-...' : '例：等候 5 分鐘、有兩件行李'}
            className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-2xl focus:outline-none focus:border-blue-500 text-sm dark:text-white resize-none"
          />
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 text-sm px-4 py-2.5 rounded-xl text-center">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !pickup || !dropoff || !route}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-2xl font-medium text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {submitting ? '建立中...' : `確認建立訂單${estimatedFare ? ` ($${estimatedFare})` : ''}`}
        </button>
      </div>
    </div>
  )
}

function TopBar({ onBack, title }: { onBack: () => void; title: string }) {
  return (
    <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-10">
      <div className="max-w-md mx-auto px-4 h-16 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <span className="text-lg">←</span>
        </button>
        <span className="text-lg font-bold text-zinc-900 dark:text-white">{title}</span>
      </div>
    </nav>
  )
}

function ServiceCard({
  icon,
  title,
  desc,
  selected,
  onClick
}: {
  icon: string
  title: string
  desc: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-5 rounded-2xl border-2 transition-all cursor-pointer ${
        selected
          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950'
          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-2xl">
          {icon}
        </div>
        <div className="flex-1">
          <div className={`font-semibold ${selected ? 'text-blue-700 dark:text-blue-400' : 'text-zinc-900 dark:text-white'}`}>
            {title}
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{desc}</div>
        </div>
        <div
          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
            selected ? 'border-blue-600 bg-blue-600' : 'border-zinc-300 dark:border-zinc-700'
          }`}
        >
          {selected && <span className="text-white text-xs">✓</span>}
        </div>
      </div>
    </button>
  )
}
