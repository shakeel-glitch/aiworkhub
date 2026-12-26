import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getStorage, type FirebaseStorage } from 'firebase/storage'
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics'

/**
 * Firebase project configuration for AI WorkHub.
 * Reads environment variables with seamless fallback to provided credentials.
 */
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDEkeP21rYO-fR3hAo5WKbnKJohpiQgaHI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'ai-workhub-16073.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'ai-workhub-16073',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'ai-workhub-16073.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '885826834045',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:885826834045:web:fd46d0d715c4cafce4ab14',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-HY6W0G4YHP',
}

// Initialize Firebase App (singleton pattern)
export const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

// Initialize Firebase Authentication
export const auth: Auth = getAuth(app)

// Google OAuth Provider instance
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

// Initialize Cloud Firestore database
export const db: Firestore = getFirestore(app)

// Initialize Firebase Cloud Storage
export const storage: FirebaseStorage = getStorage(app)

// Initialize Firebase Analytics safely for client-side environments
export let analytics: Analytics | null = null
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app)
      }
    })
    .catch((err) => {
      console.warn('Firebase Analytics not supported in this environment:', err)
    })
}
