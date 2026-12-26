import { useState, useEffect, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2,
  UserRound,
  Globe2,
  Phone,
  Briefcase,
  X,
} from 'lucide-react'
import { Brand } from '@/components/Brand'
import { useAuth } from '@/contexts/AuthContext'
import type { UserRole } from '@/lib/db'
import { verifyOktaConnection } from '@/lib/oktaService'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

export default function Auth({
  mode: initialMode,
  forcedRole,
}: {
  mode: 'login' | 'signup'
  forcedRole?: UserRole
}) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode)
  const isLogin = mode === 'login'
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, signIn, signUp, signInWithGoogle, resetPassword, signOut } = useAuth()

  // Common Fields
  const [role, setRole] = useState<UserRole>(() => {
    if (forcedRole) return forcedRole
    const qRole = searchParams.get('role') || searchParams.get('portal')
    if (qRole === 'company' || qRole === 'recruiter') return 'company'
    if (qRole === 'admin') return 'admin'
    return 'worker'
  })

  useEffect(() => {
    if (forcedRole) {
      setRole(forcedRole)
      return
    }
    const qRole = searchParams.get('role') || searchParams.get('portal')
    if (qRole === 'company' || qRole === 'recruiter') {
      setRole('company')
    } else if (qRole === 'admin') {
      setRole('admin')
    } else if (qRole === 'worker' || qRole === 'trainer') {
      setRole('worker')
    }
  }, [forcedRole, searchParams])

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // Trainer Specific Fields
  const [language, setLanguage] = useState('Hindi')
  const [specialization, setSpecialization] = useState('AI Response Evaluation')
  const [experience, setExperience] = useState('1 - 3 years')
  const [phone, setPhone] = useState('')

  // Recruiter Specific Fields
  const [companyName, setCompanyName] = useState('')
  const [hiringNeed, setHiringNeed] = useState('Model Evaluation & RLHF')

  // Agreements & State
  const [agreed, setAgreed] = useState(true)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<{ message: string; details?: string } | null>(null)

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotSubmitting, setForgotSubmitting] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  // Enterprise Okta SSO State
  const [showOktaModal, setShowOktaModal] = useState(false)
  const [oktaCorporateEmail, setOktaCorporateEmail] = useState('')
  const [oktaDomain, setOktaDomain] = useState('sarvam-ai.okta.com')
  const [oktaLoading, setOktaLoading] = useState(false)

  async function handleOktaSSOSubmit(e: FormEvent) {
    e.preventDefault()
    if (!oktaCorporateEmail.trim()) {
      toast.error('Please enter your corporate email address.')
      return
    }
    setOktaLoading(true)
    try {
      const result = await verifyOktaConnection(oktaDomain.trim(), '')
      if (!result.success) {
        throw new Error(result.message)
      }
      throw new Error(
        'This Okta tenant responded, but SSO sign-in is not enabled until an OIDC client is configured on the server. Use email or Google.'
      )
    } catch (err: any) {
      toast.error(err?.message || 'Okta SSO verification failed.')
    } finally {
      setOktaLoading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isLogin && !agreed) {
      setError({ message: 'Please agree to the Platform Contributor Terms & NDA to continue.' })
      return
    }

    setLoading(true)

    try {
      const profile = isLogin
        ? await signIn(email.trim(), password)
        : await (async () => {
            if (!name.trim()) {
              throw new Error('Please enter your full name.')
            }
            return signUp(email.trim(), password, name.trim(), role === 'admin' ? 'worker' : role, {
              phone: phone.trim() || undefined,
              language: role === 'worker' ? language : undefined,
              skill: role === 'worker' ? specialization : undefined,
              companyName: role === 'company' ? companyName.trim() : undefined,
              experienceYears: experience,
            })
          })()
      if (forcedRole === 'admin' && profile.role !== 'admin') {
        setError({ message: 'This account is not an administrator.' })
        setLoading(false)
        return
      }
      const targetPortal = profile.role === 'admin' ? 'admin' : profile.role === 'company' ? 'company' : 'worker'
      toast.success(isLogin ? 'Signed in.' : 'Account created.')
      navigate(`/dashboard?portal=${targetPortal}`)
    } catch (err: any) {
      console.error('Authentication Error:', err)
      const rawMsg = err?.message || 'Authentication failed. Please verify your credentials.'
      setError({ message: rawMsg })
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleAuth() {
    setError(null)
    setGoogleLoading(true)
    try {
      const profile = await signInWithGoogle(role === 'admin' ? 'worker' : role)
      toast.success('Signed in with Google.')
      const targetPortal = profile.role === 'admin' ? 'admin' : profile.role === 'company' ? 'company' : 'worker'
      navigate(`/dashboard?portal=${targetPortal}`)
    } catch (err: any) {
      console.error('Google Auth Error:', err)
      setError({ message: err?.message || 'Google authentication was cancelled or encountered an error.' })
    } finally {
      setGoogleLoading(false)
    }
  }

  async function handleForgotPasswordSubmit(e: FormEvent) {
    e.preventDefault()
    if (!forgotEmail.trim()) {
      toast.error('Please enter your email address.')
      return
    }
    setForgotSubmitting(true)
    try {
      await resetPassword(forgotEmail.trim())
      setForgotSent(true)
      toast.success('Password reset instructions sent to your email.')
    } catch (err: any) {
      toast.error(err?.message || 'Could not send a reset email.')
    } finally {
      setForgotSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-[calc(100vh-80px)] overflow-hidden bg-background/50 py-10 sm:py-16">
      {/* Background ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 65% at 50% 10%, color-mix(in oklch, var(--electric) 12%, transparent), transparent 75%)',
        }}
      />

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setShowForgotModal(false)
                setForgotSent(false)
              }}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <h3 className="text-lg font-bold text-foreground">Reset Your Password</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter the email address registered with your account to receive a secure password recovery link.
            </p>

            {forgotSent ? (
              <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-600 dark:text-emerald-400">
                <p className="font-bold">Recovery link dispatched!</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  Check your inbox at <strong>{forgotEmail}</strong> for the reset link.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(false)
                    setForgotSent(false)
                  }}
                  className="mt-3 w-full rounded-md bg-electric py-2 font-bold text-electric-foreground"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-muted-foreground">Account Email</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotSubmitting}
                  className="w-full rounded-md bg-electric py-2.5 font-bold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
                >
                  {forgotSubmitting ? <Loader2 className="mx-auto size-4 animate-spin" /> : 'Send Recovery Link'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Enterprise Okta SSO Modal */}
      {showOktaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowOktaModal(false)}
              className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <div className="flex items-center gap-2 text-blue-500 font-bold text-xs mb-1">
              <Building2 className="size-4" />
              <span>Okta Enterprise SSO (SAML 2.0 / OIDC)</span>
            </div>
            <h3 className="text-lg font-bold text-foreground">Sign in with Corporate Okta</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign into your company's corporate workspace using your enterprise single sign-on credentials.
            </p>

            <form onSubmit={handleOktaSSOSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-foreground">Corporate Work Email</label>
                <input
                  type="email"
                  required
                  value={oktaCorporateEmail}
                  onChange={(e) => setOktaCorporateEmail(e.target.value)}
                  placeholder="e.g. priya@sarvam.ai or recruiter@company.ai"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground">Okta Organization Domain</label>
                <input
                  type="text"
                  required
                  value={oktaDomain}
                  onChange={(e) => setOktaDomain(e.target.value)}
                  placeholder="e.g. sarvam-ai.okta.com"
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-mono"
                />
              </div>

              <div className="rounded-lg border border-border bg-secondary/30 p-2.5 text-[0.6875rem] text-muted-foreground">
                <span className="font-bold text-foreground">Authorized Direct Routing:</span> Authenticating via Okta instantly grants access to the Recruiter Hiring Desk.
              </div>

              <button
                type="submit"
                disabled={oktaLoading}
                className="w-full rounded-md bg-blue-600 hover:bg-blue-700 py-2.5 font-bold text-white disabled:opacity-50 transition-colors shadow-sm"
              >
                {oktaLoading ? <Loader2 className="mx-auto size-4 animate-spin" /> : 'Authenticate via Okta SSO'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="relative mx-auto flex w-full max-w-lg flex-col px-4 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
          <div className="flex items-center justify-between">
            <Brand />
            <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/50 p-1 text-[0.6875rem] font-semibold">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={cn(
                  'rounded-full px-3 py-1 transition-all',
                  isLogin ? 'bg-electric text-electric-foreground font-bold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={cn(
                  'rounded-full px-3 py-1 transition-all',
                  !isLogin ? 'bg-electric text-electric-foreground font-bold shadow-xs' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                Create Account
              </button>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center gap-2 mb-1">
              <span className={cn(
                "rounded-full px-2.5 py-0.5 text-[0.625rem] font-bold uppercase tracking-wider shadow-2xs",
                role === 'company' ? "bg-electric/15 text-electric" : role === 'admin' ? "bg-purple-500/15 text-purple-600 dark:text-purple-400" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              )}>
                {role === 'company' ? 'Recruiter Hiring Desk' : role === 'admin' ? 'Root Admin Console' : 'AI Trainer Portal'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-foreground">
              {role === 'company'
                ? isLogin ? 'Recruiter & Employer Sign In' : 'Create Recruiter Account'
                : role === 'admin'
                ? 'Administrator Console Sign In'
                : isLogin ? 'AI Trainer Sign In' : 'Create AI Trainer Account'}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {role === 'company'
                ? isLogin
                  ? 'Access candidate resumes, post job requisitions, and schedule Google Meet interviews.'
                  : 'Create a recruiter account to post a role and review applications.'
                : role === 'admin'
                ? 'Administrator sign-in. The role is assigned to the listed admin email, not chosen on this form.'
                : isLogin
                ? 'Sign in to apply, track applications, and open your desk.'
                : 'Create a trainer account, then apply to roles with the profile on that account.'}
            </p>
          </div>

          {user && (
            <div className="mt-6 space-y-3 rounded-xl border border-border bg-secondary/40 p-4">
              <p className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-electric" />
                <span>
                  Signed in as <strong>{user.email || user.displayName}</strong>. A second account is not required.
                </span>
              </p>
              <Link
                to="/dashboard"
                className="inline-flex h-11 w-full items-center justify-center rounded-md bg-electric text-sm font-bold text-electric-foreground"
              >
                Open your desk
              </Link>
              <Link
                to="/find-jobs"
                className="inline-flex h-11 w-full items-center justify-center rounded-md border border-input text-sm font-semibold"
              >
                Browse jobs
              </Link>
              <button
                type="button"
                onClick={() => signOut().then(() => toast.success('Signed out'))}
                className="inline-flex h-10 w-full items-center justify-center text-sm font-semibold text-muted-foreground"
              >
                Sign out
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-bold">{error.message}</p>
                {error.details && <p className="mt-0.5 text-foreground/80">{error.details}</p>}
              </div>
            </div>
          )}

          {!user && <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {/* Account & Workspace Role Selection (Shown when not locked to a specific portal route) */}
            {!forcedRole && !isLogin && (
              <div>
                <label className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider block mb-1.5">
                  {isLogin ? 'Select Workspace & Portal to Access' : 'Select Account & Workspace Type'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('worker')}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-xl border p-2.5 text-xs text-center transition-all',
                      role === 'worker'
                        ? 'border-emerald-500 bg-emerald-500/10 font-bold text-foreground shadow-xs'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:border-foreground/30'
                    )}
                  >
                    <UserRound className={cn('size-4 mb-1', role === 'worker' ? 'text-emerald-500' : 'text-muted-foreground')} />
                    <span className="font-bold">AI Trainer</span>
                    <span className="text-[0.625rem] font-normal text-muted-foreground">Work & Learn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('company')}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-xl border p-2.5 text-xs text-center transition-all',
                      role === 'company'
                        ? 'border-electric bg-electric/10 font-bold text-foreground shadow-xs'
                        : 'border-border bg-secondary/30 text-muted-foreground hover:border-foreground/30'
                    )}
                  >
                    <Building2 className={cn('size-4 mb-1', role === 'company' ? 'text-electric' : 'text-muted-foreground')} />
                    <span className="font-bold">Recruiter</span>
                    <span className="text-[0.625rem] font-normal text-muted-foreground">Hire & Interview</span>
                  </button>

                </div>
                <p className="mt-2 text-[0.6875rem] text-muted-foreground">
                  Administrator access is assigned to accounts created by an existing administrator.
                </p>
              </div>
            )}

            {/* Name Field (Sign Up only) */}
            {!isLogin && (
              <div>
                <label htmlFor="auth-name" className="text-xs font-semibold text-foreground">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground/60 hover:border-foreground/40 focus:border-ring focus:outline-hidden"
                />
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="auth-email" className="text-xs font-semibold text-foreground">
                {role === 'company'
                  ? 'Recruiter / Enterprise Work Email'
                  : role === 'admin'
                  ? 'Administrator Username or Email'
                  : 'AI Trainer Email Address'}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'company' ? 'hiring@company.com' : 'you@email.com'}
                className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground/60 hover:border-foreground/40 focus:border-ring focus:outline-hidden"
              />
            </div>

            {/* Password Field with Show/Hide toggle */}
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="text-xs font-semibold text-foreground">
                  {isLogin ? 'Password' : 'Create Password'}
                </label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[0.6875rem] font-semibold text-electric hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-11 w-full rounded-md border border-input bg-background pr-10 pl-3 text-sm placeholder:text-muted-foreground/60 hover:border-foreground/40 focus:border-ring focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {/* Additional Fields for Trainer Registration */}
            {!isLogin && role === 'worker' && (
              <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-border bg-secondary/20 p-3.5 text-xs">
                <div>
                  <label className="font-semibold text-muted-foreground flex items-center gap-1">
                    <Globe2 className="size-3 text-electric" />
                    Primary Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-medium"
                  >
                    <option value="Hindi">Hindi (हिंदी)</option>
                    <option value="English">English</option>
                    <option value="Tamil">Tamil (தமிழ்)</option>
                    <option value="Telugu">Telugu (తెలుగు)</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                    <option value="Marathi">Marathi (मराठी)</option>
                    <option value="Spanish">Spanish (Español)</option>
                    <option value="Kannada">Kannada (ಕನ್ನಡ)</option>
                    <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-muted-foreground flex items-center gap-1">
                    <Briefcase className="size-3 text-electric" />
                    Primary Specialization
                  </label>
                  <select
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-medium"
                  >
                    <option value="AI Response Evaluation">AI Response Evaluation (RLHF)</option>
                    <option value="Audio Transcription">Audio Transcription &amp; ASR</option>
                    <option value="Adversarial Red-Teaming">Safety &amp; Red-Teaming</option>
                    <option value="AI Coding Evaluation">AI Coding &amp; Algorithms</option>
                    <option value="Machine Translation">Machine Translation Post-Editing</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-muted-foreground">Experience Level</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-medium"
                  >
                    <option value="0 - 1 years">Beginner (0 - 1 years)</option>
                    <option value="1 - 3 years">Intermediate (1 - 3 years)</option>
                    <option value="3 - 5 years">Advanced (3 - 5 years)</option>
                    <option value="5+ years">Senior / Lead (5+ years)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-muted-foreground flex items-center gap-1">
                    <Phone className="size-3 text-electric" />
                    Phone (for interview notifications)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-medium"
                  />
                </div>
              </div>
            )}

            {/* Additional Fields for Recruiter Registration */}
            {!isLogin && role === 'company' && (
              <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-border bg-secondary/20 p-3.5 text-xs">
                <div>
                  <label className="font-semibold text-muted-foreground">Company / Organization</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company name"
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-muted-foreground">Primary Hiring Need</label>
                  <select
                    value={hiringNeed}
                    onChange={(e) => setHiringNeed(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-medium"
                  >
                    <option value="Model Evaluation & RLHF">Model Evaluation &amp; RLHF</option>
                    <option value="Indic Audio & Multimodal">Indic Audio &amp; Multimodal</option>
                    <option value="Red-Teaming & Safety Audits">Red-Teaming &amp; Safety Audits</option>
                    <option value="Code Benchmark Review">Code Benchmark Review</option>
                  </select>
                </div>
              </div>
            )}

            {/* Terms Checkbox (Sign Up) / Remember Me (Sign In) */}
            <div className="flex items-center justify-between text-xs">
              {!isLogin ? (
                <label className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="rounded border-input text-electric focus:ring-electric"
                  />
                  <span>
                    I agree to the <Link to="/trust" className="underline font-semibold text-foreground">Contributor NDA</Link> &amp; Privacy Terms
                  </span>
                </label>
              ) : (
                <label className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-input text-electric focus:ring-electric"
                  />
                  <span>Remember this device</span>
                </label>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || googleLoading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-electric px-4 text-sm font-bold text-electric-foreground shadow-md transition-all hover:bg-electric/90 disabled:opacity-50"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {isLogin ? 'Sign in' : 'Create account'}
            </button>

          </form>}

          {!user && <>
          {/* Social Sign In Divider */}
          <div className="relative my-5 text-center">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <span className="relative bg-card px-2 text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
              Or authenticate with
            </span>
          </div>

          {/* Google Auth Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={loading || googleLoading}
            className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-input bg-background px-4 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
          >
            {googleLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <svg className="size-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>Sign in with Google</span>
          </button>

          {/* Enterprise Okta SSO Button */}
          <button
            type="button"
            onClick={() => setShowOktaModal(true)}
            disabled={loading || googleLoading || oktaLoading}
            className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-input bg-background px-4 text-sm font-semibold transition-colors hover:bg-secondary disabled:opacity-50 text-foreground"
          >
            <Building2 className="size-4 text-blue-500" />
            <span>Sign in with Enterprise SSO (Okta)</span>
          </button>
          </>}

          {/* Security & Compliance Badges */}
          <div className="mt-6 border-t border-border pt-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-3 text-[0.6875rem] text-muted-foreground">
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-3 text-emerald-500" />
                256-Bit TLS Protected
              </span>
              <span>·</span>
              <span>Firebase Authentication</span>
            </div>
          </div>
        </div>

        <Link
          to="/"
          className="mt-6 inline-flex min-h-10 items-center justify-center gap-1.5 self-center text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          Return to home page
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </main>
  )
}
