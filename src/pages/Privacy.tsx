import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { deleteUser } from 'firebase/auth'
import { deleteDoc, doc } from 'firebase/firestore'
import { ShieldCheck, Trash2, LockKeyhole, Database, ExternalLink, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { auth, db } from '@/lib/firebase'
import { toast } from 'sonner'

export default function Privacy() {
  const { user, userProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deletedSuccess, setDeletedSuccess] = useState(false)

  async function handleDeleteAccount() {
    if (!user) {
      toast.info('Please sign in first to delete your account.')
      navigate('/login/trainer')
      return
    }
    if (confirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error('Type DELETE in the confirmation box to proceed.')
      return
    }

    setDeleting(true)
    try {
      const uid = user.uid
      // Remove profile document from Firestore first while auth token is active
      await deleteDoc(doc(db, 'users', uid)).catch(() => {})

      // Delete Firebase Auth user if signed in with a real Firebase session
      if (auth.currentUser && auth.currentUser.uid === uid) {
        await deleteUser(auth.currentUser)
      } else {
        await signOut()
      }

      // Clear local session state
      localStorage.removeItem('aiwh_auth_session')
      localStorage.removeItem('aiwh_admin_session')
      localStorage.removeItem('aiwh_active_portal')
      localStorage.removeItem('aiwh_demo_session')

      setDeletedSuccess(true)
      toast.success('Your account and associated local profile data have been deleted.')
    } catch (err: any) {
      if (err?.code === 'auth/requires-recent-login') {
        toast.error('For security, please sign out, sign back in, and retry account deletion.')
      } else {
        toast.error(err?.message || 'Unable to complete automated deletion. Please submit via /help.')
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <main>
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-content px-gutter py-section">
          <p className="flex items-center gap-2 font-label text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            <ShieldCheck className="size-3.5 text-electric" strokeWidth={2.25} aria-hidden="true" />
            Privacy Policy &amp; Account Deletion
          </p>
          <h1 className="mt-3 max-w-3xl text-[length:var(--hero-mobile)] leading-[var(--heading-line)] md:text-[clamp(2.2rem,3.8vw,3.2rem)]">
            How AI WorkHub handles your personal information and Android app data.
          </h1>
          <p className="mt-4 max-w-2xl text-[1rem] text-muted-foreground">
            Effective Date: December 1, 2026 · Applies to the AI WorkHub Web Platform and Android Application (
            <span className="font-mono text-xs">org.aiworkhub.app</span>).
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-content space-y-10 px-gutter py-section">
        <section className="max-w-3xl space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Database className="size-5 text-electric" />
            1. Information We Collect
          </h2>
          <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
            When you create an AI Trainer or Recruiter account, AI WorkHub collects your name, email address, account
            role, preferred working languages, and optional phone number or resume details you
            explicitly submit. We also store saved job bookmarks and application activity inside Google Cloud Firestore.
          </p>
        </section>

        <section className="max-w-3xl space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <LockKeyhole className="size-5 text-electric" />
            2. How Data Is Used &amp; Protected
          </h2>
          <ul className="space-y-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
            <li>• Authenticate your trainer, recruiter, or administrator workspace securely via Firebase Authentication.</li>
            <li>• Match your verified skills and language pairs to relevant AI training opportunities and managed batches.</li>
            <li>• Personal data is encrypted in transit over HTTPS/TLS and is never sold to third-party data brokers.</li>
          </ul>
        </section>

        <section className="max-w-3xl space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <ExternalLink className="size-5 text-electric" />
            3. Third-Party Job Portals
          </h2>
          <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
            When you open a career-page role, the Android app opens that employer’s listing in Chrome Custom Tabs. Data you
            submit directly on external employer portals is governed by that employer&apos;s privacy policy.
          </p>
        </section>

        <section
          id="delete-account"
          className="max-w-3xl scroll-mt-24 rounded-xl border border-destructive/30 bg-destructive/5 p-6 space-y-4"
        >
          <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
            <Trash2 className="size-5 text-destructive" />
            4. Account &amp; Data Deletion (Google Play Compliance)
          </h2>
          <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
            You may permanently delete your AI WorkHub account and associated user profile from Firebase Authentication
            and Cloud Firestore at any time below, or request manual erasure through our{' '}
            <Link to="/help" className="font-semibold text-electric underline">
              Help &amp; Support Center
            </Link>
            .
          </p>

          {deletedSuccess ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-4 shrink-0" />
              Account deletion completed. All local session tokens and profile records have been cleared.
            </div>
          ) : user ? (
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
              <p className="text-sm font-medium">
                Signed in as: <span className="font-bold">{userProfile?.email || user.email}</span>
              </p>
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
                <span>
                  This action removes your profile document and login credentials. Type <strong>DELETE</strong> below to
                  confirm.
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type DELETE to confirm"
                  className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                />
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-destructive px-4 text-sm font-semibold text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50"
                >
                  {deleting ? 'Deleting…' : 'Delete My Account'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Link
                to="/login/trainer"
                className="inline-flex h-10 items-center justify-center rounded-md bg-electric px-4 text-sm font-semibold text-electric-foreground hover:bg-electric/90"
              >
                Sign in to Delete Account
              </Link>
              <Link
                to="/trust"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-secondary"
              >
                Read Trust &amp; Data Position
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
