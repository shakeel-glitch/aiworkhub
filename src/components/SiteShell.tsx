import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, LogIn, LogOut, Menu, Moon, Sun, UserCircle2, X } from 'lucide-react'
import { Brand } from '@/components/Brand'
import { PhotoCredits } from '@/components/PhotoCredits'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'

/* The shell: one sticky bar, the mark at the left, the five places a visitor
   actually goes, and one electric action. At 360 it folds into a single
   control that opens a full panel with a visible Close. */

interface NavItem {
  to: string
  label: string
  badge?: string
}

const primary: NavItem[] = [
  { to: '/find-jobs', label: 'Find jobs' },
  { to: '/hire-trainers', label: 'Post a role' },
]

const secondary: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/help', label: 'Help' },
  { to: '/trust', label: 'Trust' },
  { to: '/privacy', label: 'Privacy & deletion' },
]

const THEME_KEY = 'aiwh-theme'

function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof document === 'undefined') return false
    return document.documentElement.classList.contains('dark')
  })

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', dark)
    try {
      window.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
    } catch {
      /* storage can be blocked; the class is what matters */
    }
  }, [dark])

  return { dark, toggle: () => setDark((d) => !d) }
}

function ThemeToggle({ className }: { className?: string }) {
  const { dark, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-md border border-border text-foreground transition-colors hover:bg-secondary',
        className
      )}
    >
      {dark ? <Sun className="size-4" strokeWidth={2} aria-hidden="true" /> : <Moon className="size-4" strokeWidth={2} aria-hidden="true" />}
      <span className="sr-only">{dark ? 'Switch to light theme' : 'Switch to dark theme'}</span>
    </button>
  )
}

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { user, userProfile, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-4 px-gutter">
        <Link to="/" className="flex min-h-11 items-center rounded-md" aria-label="AI WorkHub home">
          <Brand />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {primary.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="flex min-h-10 items-center gap-1.5 rounded-md px-3 text-[0.875rem] font-semibold text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <span>{l.label}</span>
              {l.badge ? (
                <span className="rounded bg-electric/15 px-1.5 py-0.5 text-[0.625rem] font-bold text-electric">
                  {l.badge}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                className="flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-sm transition-all hover:bg-secondary"
              >
                {userProfile?.photoURL || user.photoURL ? (
                  <img
                    src={userProfile?.photoURL || user.photoURL || ''}
                    alt=""
                    width={22}
                    height={22}
                    className="size-5 rounded-full object-cover shrink-0"
                    style={{ width: '22px', height: '22px', minWidth: '22px', minHeight: '22px', maxWidth: '22px', maxHeight: '22px', borderRadius: '9999px', objectFit: 'cover' }}
                  />
                ) : (
                  <UserCircle2 className="size-4 text-electric shrink-0" />
                )}
                <span>{(userProfile?.displayName || user.displayName || user.email || 'User').split(' ')[0]}</span>
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase font-bold text-muted-foreground">
                  {userProfile?.role || 'worker'}
                </span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await signOut()
                  navigate('/login')
                }}
                className="flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-secondary"
                title="Sign Out"
              >
                <LogOut className="size-3.5" />
                <span>Exit</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="flex min-h-10 items-center gap-1.5 rounded-md px-3 text-[0.875rem] font-semibold text-foreground/85 transition-colors hover:text-foreground hover:bg-secondary"
              >
                <LogIn className="size-4" strokeWidth={2} aria-hidden="true" />
                Log in
              </Link>
              <Link
                to="/signup"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-electric px-4 text-[0.875rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90 shadow-sm"
              >
                Sign up
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-md border border-border"
          >
            <Menu className="size-5" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </div>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-[100] flex h-dvh w-full flex-col bg-background text-foreground lg:hidden"
            style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-gutter">
              <Link to="/" onClick={() => setOpen(false)} className="flex min-h-11 min-w-0 items-center rounded-md">
                <Brand />
              </Link>
              <div className="flex items-center gap-2 shrink-0">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-[0.8125rem] font-semibold text-foreground hover:bg-secondary"
                >
                  <X className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain bg-background px-gutter pb-10">
              <p className="pt-4 text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Menu</p>
              <nav aria-label="All pages" className="mt-2">
                <ul className="divide-y divide-border">
                  {[...primary, ...secondary].map((l) => (
                    <li key={l.to}>
                      <Link
                        to={l.to}
                        onClick={() => setOpen(false)}
                        className="flex min-h-13 items-center justify-between gap-3 text-[1rem] font-semibold text-foreground hover:text-electric transition-colors"
                      >
                        <span className="truncate">{l.label}</span>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-6 flex flex-col gap-2.5 border-t border-border pt-6">
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-electric px-4 text-xs font-bold text-electric-foreground shadow-sm"
                    >
                      <UserCircle2 className="size-4 shrink-0" />
                      <span>Open {userProfile?.role === 'company' ? 'Recruiter Desk' : userProfile?.role === 'admin' ? 'Admin Console' : 'Dashboard'}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        setOpen(false)
                        await signOut()
                        navigate('/login')
                      }}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground"
                    >
                      <LogOut className="size-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-electric px-4 text-xs font-bold text-electric-foreground shadow-sm"
                    >
                      Sign up
                    </Link>
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-input bg-card px-4 text-xs font-semibold text-foreground"
                    >
                      Log in
                    </Link>
                    <Link
                      to="/help"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground"
                    >
                      Help
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary">
      <div className="mx-auto w-full max-w-content px-gutter py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-[0.8125rem] leading-relaxed text-muted-foreground">
              Companies post AI training roles. Trainers apply with an account. Career-page links open on the employer’s site.
            </p>
          </div>
          <nav aria-label="For companies">
            <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Companies</p>
            <ul className="mt-3 space-y-1.5 text-[0.875rem]">
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/hire-trainers">Post a role</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/solutions">Solutions</Link></li>
            </ul>
          </nav>
          <nav aria-label="For trainers">
            <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Trainers</p>
            <ul className="mt-3 space-y-1.5 text-[0.875rem]">
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/find-jobs">Find jobs</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/become-trainer">Become a trainer</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/academy">Academy</Link></li>
            </ul>
          </nav>
          <nav aria-label="Platform">
            <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Platform</p>
            <ul className="mt-3 space-y-1.5 text-[0.875rem]">
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/dashboard">Dashboard</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/help">Help</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/trust">Trust &amp; data</Link></li>
              <li><Link className="inline-flex min-h-8 items-center hover:underline" to="/privacy">Privacy &amp; deletion</Link></li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-5 text-[0.75rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            AI WorkHub · Companies post AI training roles. Trainers apply with an account.
          </p>
          <PhotoCredits className="text-[0.75rem]" />
        </div>
      </div>
    </footer>
  )
}
