import { setOptions, importLibrary } from '@googlemaps/js-api-loader'

let initialized = false

/**
 * 新版 Google Maps Loader (v2)
 */
export function getMapsLoader() {
  if (!initialized) {
    setOptions({
      key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!,
      v: 'weekly',
      language: 'zh-TW',
      region: 'TW'
    })
    initialized = true
  }

  return {
    importLibrary,
  }
}
