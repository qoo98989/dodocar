'use client'

import { useEffect, useRef, useState } from 'react'
import { getMapsLoader } from '@/lib/google-maps'
import type { LocationValue } from './LocationPicker'

export type RouteInfo = {
  distanceMeters: number
  durationSeconds: number
}

type Props = {
  pickup: LocationValue | null
  dropoff: LocationValue | null
  onRouteCalculated?: (info: RouteInfo | null) => void
  height?: string
}

// 高雄市中心
const DEFAULT_CENTER = { lat: 22.6273, lng: 120.3014 }

export default function RouteMap({
  pickup,
  dropoff,
  onRouteCalculated,
  height = '320px'
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const rendererRef = useRef<google.maps.DirectionsRenderer | null>(null)
  const directionsServiceRef = useRef<google.maps.DirectionsService | null>(null)
  const pickupMarkerRef = useRef<google.maps.Marker | null>(null)
  const dropoffMarkerRef = useRef<google.maps.Marker | null>(null)

  const [mapReady, setMapReady] = useState(false)
  const [routeError, setRouteError] = useState<string | null>(null)

  // 初始化地圖
  useEffect(() => {
    let mounted = true

    Promise.all([
      getMapsLoader().importLibrary('maps'),
      getMapsLoader().importLibrary('routes')
    ])
      .then(([maps, routes]) => {
        if (!mounted || !containerRef.current) return

        const map = new maps.Map(containerRef.current, {
          center: DEFAULT_CENTER,
          zoom: 13,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: 'greedy',
          mapId: 'DEMO_MAP_ID'
        })
        mapRef.current = map

        const renderer = new routes.DirectionsRenderer({
          map,
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: '#2563eb',
            strokeWeight: 5,
            strokeOpacity: 0.85
          }
        })
        rendererRef.current = renderer
        directionsServiceRef.current = new routes.DirectionsService()

        setMapReady(true)
      })
      .catch((err) => {
        console.error('Google Maps 載入失敗:', err)
        setRouteError('地圖載入失敗')
      })

    return () => {
      mounted = false
    }
  }, [])

  // 更新標記與路線
  useEffect(() => {
    if (!mapReady || !mapRef.current) return
    const map = mapRef.current

    // 清掉舊標記
    pickupMarkerRef.current?.setMap(null)
    dropoffMarkerRef.current?.setMap(null)
    pickupMarkerRef.current = null
    dropoffMarkerRef.current = null

    const pickupLatLng = pickup ? new google.maps.LatLng(pickup.lat, pickup.lng) : null
    const dropoffLatLng = dropoff ? new google.maps.LatLng(dropoff.lat, dropoff.lng) : null

    // 放上自訂顏色標記
    if (pickupLatLng) {
      pickupMarkerRef.current = new google.maps.Marker({
        map,
        position: pickupLatLng,
        label: { text: 'A', color: 'white', fontWeight: 'bold' },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 14,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2
        }
      })
    }
    if (dropoffLatLng) {
      dropoffMarkerRef.current = new google.maps.Marker({
        map,
        position: dropoffLatLng,
        label: { text: 'B', color: 'white', fontWeight: 'bold' },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 14,
          fillColor: '#22c55e',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2
        }
      })
    }

    // 兩點都有：規劃路線
    if (pickupLatLng && dropoffLatLng && directionsServiceRef.current && rendererRef.current) {
      setRouteError(null)
      directionsServiceRef.current.route(
        {
          origin: pickupLatLng,
          destination: dropoffLatLng,
          travelMode: google.maps.TravelMode.DRIVING,
          region: 'tw'
        },
        (result, status) => {
          if (status === google.maps.DirectionsStatus.OK && result) {
            rendererRef.current!.setDirections(result)
            const leg = result.routes[0].legs[0]
            onRouteCalculated?.({
              distanceMeters: leg.distance?.value || 0,
              durationSeconds: leg.duration?.value || 0
            })
          } else {
            console.warn('Directions failed:', status)
            setRouteError('無法規劃路線')
            rendererRef.current!.set('directions', null)
            onRouteCalculated?.(null)
          }
        }
      )
    } else {
      // 只有一個點：清掉路線並 zoom 過去
      rendererRef.current?.set('directions', null)
      onRouteCalculated?.(null)
      if (pickupLatLng) map.panTo(pickupLatLng)
      else if (dropoffLatLng) map.panTo(dropoffLatLng)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pickup, dropoff])

  return (
    <div className="relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
      <div ref={containerRef} style={{ width: '100%', height }} />
      {!mapReady && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-zinc-500">
          地圖載入中...
        </div>
      )}
      {routeError && (
        <div className="absolute bottom-2 left-2 right-2 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-xs px-3 py-1.5 rounded-lg">
          {routeError}
        </div>
      )}
    </div>
  )
}
