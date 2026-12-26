import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

let bridgeInitialized = false

/**
 * Opens an external URL (such as an ATS job application destination) cleanly:
 * - On Android/iOS native Capacitor: opens an in-app Chrome Custom Tab via @capacitor/browser
 *   so users stay inside the WorkHub task flow with a one-tap return bar.
 * - On web browsers: opens a secure new tab.
 */
export async function openExternalUrl(url: string): Promise<void> {
  const target = (url || '').trim()
  if (!target || target === '#') return

  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({
        url: target,
        presentationStyle: 'popover',
        toolbarColor: '#151b33',
      })
      return
    } catch {
      // Fallback to standard window open if browser plugin unavailable
    }
  }

  window.open(target, '_blank', 'noopener,noreferrer')
}

/**
 * Syncs native Android status bar appearance with the active light/dark theme.
 */
export async function syncNativeStatusBar(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light })
    await StatusBar.setBackgroundColor({ color: isDark ? '#0b1020' : '#ffffff' })
  } catch {
    // Ignore on platforms where status bar customization is unsupported
  }
}

/**
 * Initializes native Android lifecycle hooks:
 * - Hardware back-button navigation (navigates router history before exiting)
 * - StatusBar theme sync & SplashScreen dismissal
 */
export function initNativeMobileBridge(): () => void {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform() || bridgeInitialized) {
    return () => {}
  }

  bridgeInitialized = true
  document.documentElement.classList.add('cap-native')

  void syncNativeStatusBar()
  void SplashScreen.hide().catch(() => {})

  // Observe dark-mode class changes to keep native status bar aligned
  const observer = new MutationObserver(() => {
    void syncNativeStatusBar()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  let removeBackListener: (() => void) | null = null
  void CapApp.addListener('backButton', ({ canGoBack }) => {
    const path = window.location.pathname
    if (canGoBack && path !== '/' && window.history.length > 1) {
      window.history.back()
    } else {
      void CapApp.exitApp()
    }
  }).then((handle) => {
    removeBackListener = () => {
      void handle.remove()
    }
  }).catch(() => {})

  return () => {
    observer.disconnect()
    removeBackListener?.()
    bridgeInitialized = false
  }
}
