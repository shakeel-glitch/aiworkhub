import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  updateProfile as fbUpdateProfile,
  onAuthStateChanged,
  type User,
} from 'firebase/auth'
import { auth, googleProvider } from '@/lib/firebase'
import {
  getUserProfile,
  setUserProfile,
  type UserProfile,
  type UserRole,
} from '@/lib/db'
import { purgeStaleRoleSessions } from '@/lib/security/roleAuthority'

interface AuthContextType {
  user: User | null
  userProfile: UserProfile | null
  loading: boolean
  signUp: (
    email: string,
    pass: string,
    name: string,
    role: UserRole,
    extra?: {
      phone?: string
      language?: string
      skill?: string
      companyName?: string
      experienceYears?: string
    }
  ) => Promise<UserProfile>
  signIn: (email: string, pass: string) => Promise<UserProfile>
  signInWithGoogle: (defaultRole?: UserRole) => Promise<UserProfile>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  refreshProfile: () => Promise<void>
  updateProfileData: (data: Partial<UserProfile>) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function configuredAdminEmails(): string[] {
  const raw = (import.meta.env.VITE_ADMIN_EMAILS as string | undefined) || 'admin@ai-workhub.org'
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

export function isConfiguredAdmin(email?: string | null): boolean {
  if (!email) return false
  return configuredAdminEmails().includes(email.trim().toLowerCase())
}

function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || ''
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return 'Incorrect email or password.'
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Sign in instead.'
  }
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters.'
  if (code === 'auth/invalid-email') return 'Enter a valid email address.'
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a moment and try again.'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was closed before it finished.'
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Check your connection and try again.'
  }
  const message = (err as { message?: string })?.message
  return message || 'Authentication failed.'
}

function resolveRole(email: string, requested: UserRole, existing?: UserRole): UserRole {
  if (existing === 'admin' || isConfiguredAdmin(email)) return 'admin'
  if (requested === 'admin') return 'worker'
  return existing || requested
}

function blankProfile(firebaseUser: User, role: UserRole, name?: string): UserProfile {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    displayName: name || firebaseUser.displayName || 'Member',
    role,
    verified: false,
    languages: [],
    skills: [],
    agreementScore: 0,
    completedBatches: 0,
    earningsINR: 0,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userProfile, setUserProfileState] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(firebaseUser: User, requestedRole?: UserRole) {
    const email = firebaseUser.email || ''
    const existing = await getUserProfile(firebaseUser.uid)
    const role = resolveRole(email, requestedRole || existing?.role || 'worker', existing?.role)
    if (existing) {
      const next = existing.role === role ? existing : { ...existing, role }
      if (existing.role !== role) {
        await setUserProfile(next)
      }
      setUserProfileState(next)
      return next
    }

    const created = blankProfile(firebaseUser, role)
    await setUserProfile(created)
    setUserProfileState(created)
    return created
  }

  useEffect(() => {
    purgeStaleRoleSessions()
    try {
      localStorage.removeItem('aiwh_managed_accounts')
    } catch {
      // Ignore storage failures.
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser)
        try {
          await loadProfile(currentUser)
        } catch (err) {
          console.warn('Could not load profile:', err)
          setUserProfileState(blankProfile(currentUser, isConfiguredAdmin(currentUser.email) ? 'admin' : 'worker'))
        }
      } else {
        setUser(null)
        setUserProfileState(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  async function signUp(
    email: string,
    pass: string,
    name: string,
    role: UserRole,
    extra?: {
      phone?: string
      language?: string
      skill?: string
      companyName?: string
      experienceYears?: string
    }
  ) {
    if (role === 'admin' && !isConfiguredAdmin(email)) {
      throw new Error('Administrator accounts are created by an existing administrator.')
    }
    if (!email.includes('@')) {
      throw new Error('Enter a valid email address.')
    }

    let cred
    try {
      cred = await createUserWithEmailAndPassword(auth, email.trim(), pass)
    } catch (err) {
      throw new Error(authErrorMessage(err))
    }

    try {
      await fbUpdateProfile(cred.user, { displayName: name })
    } catch (err) {
      console.warn('Could not update display name:', err)
    }

    const assignedRole = resolveRole(email, role)
    const profile: UserProfile = {
      ...blankProfile(cred.user, assignedRole, name.trim()),
      phone: extra?.phone?.trim() || undefined,
      languages: extra?.language ? [extra.language] : [],
      skills: extra?.skill ? [extra.skill] : [],
    }

    await setUserProfile(profile)
    setUser(cred.user)
    setUserProfileState(profile)
    return profile
  }

  async function signIn(email: string, pass: string) {
    if (!email.includes('@')) {
      throw new Error('Enter the email address on the account.')
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), pass)
      setUser(cred.user)
      return await loadProfile(cred.user)
    } catch (err) {
      throw new Error(authErrorMessage(err))
    }
  }

  async function signInWithGoogle(defaultRole: UserRole = 'worker') {
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      setUser(cred.user)
      const requested = isConfiguredAdmin(cred.user.email) ? 'admin' : defaultRole === 'admin' ? 'worker' : defaultRole
      return await loadProfile(cred.user, requested)
    } catch (err) {
      throw new Error(authErrorMessage(err))
    }
  }

  async function signOut() {
    purgeStaleRoleSessions()
    await fbSignOut(auth)
    setUser(null)
    setUserProfileState(null)
  }

  async function resetPassword(email: string) {
    if (!email.includes('@')) {
      throw new Error('Enter a valid email address.')
    }
    try {
      await sendPasswordResetEmail(auth, email.trim())
    } catch (err) {
      throw new Error(authErrorMessage(err))
    }
  }

  async function refreshProfile() {
    if (user) await loadProfile(user)
  }

  async function updateProfileData(data: Partial<UserProfile>) {
    if (!user || !userProfile) return
    const updated: UserProfile = {
      ...userProfile,
      ...data,
      uid: user.uid,
      email: userProfile.email,
      role: userProfile.role,
    }
    await setUserProfile(updated)
    setUserProfileState(updated)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        resetPassword,
        refreshProfile,
        updateProfileData,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
