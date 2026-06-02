'use client'

import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api'

interface MapProps {
  center?: { lat: number; lng: number }
  pickup?: { lat: number; lng: number }
  dropoff?: { lat: number; lng: number }
  height?: string
}

const containerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '16px',
}

const defaultCenter = {
  lat: 22.6273,
  lng: 120.3014,
}

export default function Map({ center, pickup, dropoff, height = '300px' }: MapProps) {
  const mapCenter = center || defaultCenter

  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
      <LoadScript googleMapsApiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}>
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={mapCenter}
          zoom={14}
          options={{
            disableDefaultUI: true,
            zoomControl: true,
            styles: [
              {
                featureType: 'poi',
                elementType: 'labels',
                stylers: [{ visibility: 'off' }],
              },
            ],
          }}
        >
          {pickup && (
            <Marker
              position={pickup}
              label={{ text: '取', color: '#fff', fontSize: '14px' }}
              icon={{
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: '#3b82f6',
                fillOpacity: 1,
                strokeColor: '#fff',
                strokeWeight: 2,
                scale: 8,
              }}
            />
          )}
          {dropoff && (
            <Marker
              position={dropoff}
              label={{ text: '送', color: '#fff', fontSize: '14px' }}
              icon={{
                path: window.google.maps.SymbolPath.CIRCLE,
                fillColor: '#22c55e',
                fillOpacity: 1,
                strokeColor: '#fff',
                strokeWeight: 2,
                scale: 8,
              }}
            />
          )}
        </GoogleMap>
      </LoadScript>
    </div>
  )
}
