import { Capacitor } from '@capacitor/core'

/**
 * Resolves backend API endpoints cleanly across Web (same-origin Vite/Node server)
 * and Native Android (Capacitor WebView, which runs from https://localhost).
 *
 * Set VITE_API_BASE_URL in .env to your deployed HTTPS backend origin before
 * building the Play Store Android release bundle.
 */
export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
  return configured
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const base = getApiBaseUrl()
  if (base) {
    return `${base}${normalizedPath}`
  }
  return normalizedPath
}

export function isNativeMobile(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export function hasConfiguredMobileApi(): boolean {
  if (!isNativeMobile()) return true
  return Boolean(getApiBaseUrl())
}
