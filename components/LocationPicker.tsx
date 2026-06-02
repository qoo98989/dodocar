'use client'

import { useEffect, useRef, useState } from 'react'
import { getMapsLoader } from '@/lib/google-maps'

export type LocationValue = {
  address: string
  lat: number
  lng: number
  placeId?: string
}

type Props = {
  label: string
  placeholder?: string
  icon?: string
  value: LocationValue | null
  onChange: (loc: LocationValue | null) => void
  /** 偏好搜尋的區域中心（高雄市） */
  bias?: { lat: number; lng: number }
}

/**
 * 地址搜尋輸入框：使用 Places Autocomplete。
 * 選定後回傳 lat/lng/placeId。
 */
export default function LocationPicker({
  label,
  placeholder = '輸入地址搜尋',
  icon = '📍',
  value,
  onChange,
  bias
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
  const [text, setText] = useState(value?.address || '')

  useEffect(() => {
    setText(value?.address || '')
  }, [value])

  useEffect(() => {
    let mounted = true
    getMapsLoader()
      .importLibrary('places')
      .then((places) => {
        if (!mounted || !inputRef.current) return

        const ac = new places.Autocomplete(inputRef.current, {
          fields: ['place_id', 'formatted_address', 'name', 'geometry'],
          componentRestrictions: { country: 'tw' },
          types: ['geocode', 'establishment']
        })

        // 偏好高雄市範圍
        if (bias) {
          const center = new google.maps.LatLng(bias.lat, bias.lng)
          const circle = new google.maps.Circle({ center, radius: 30000 })
          ac.setBounds(circle.getBounds()!)
        }

        ac.addListener('place_changed', () => {
          const place = ac.getPlace()
          if (!place.geometry?.location) return
          const loc: LocationValue = {
            address: place.formatted_address || place.name || '',
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng(),
            placeId: place.place_id
          }
          setText(loc.address)
          onChange(loc)
        })

        autocompleteRef.current = ac
      })
      .catch((err) => {
        console.error('Google Maps Places 載入失敗:', err)
      })

    return () => {
      mounted = false
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current)
      }
    }
  }, [bias, onChange])

  return (
    <div>
      <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg pointer-events-none">
          {icon}
        </span>
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (e.target.value === '') onChange(null)
          }}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-3 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 rounded-2xl focus:outline-none focus:border-blue-500 text-sm dark:text-white"
        />
      </div>
    </div>
  )
}
