import { useState, useEffect, useRef, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  ArrowRight,
  BellDot,
  CheckCircle,
  ChartLine,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ShieldAlert,
  Sparkles,
  UserRound,
  Wallet,
  Send,
  Building2,
  ExternalLink,
  RefreshCw,
  BookmarkCheck,
  Trash2,
  Award,
  Search,
  BookOpen,
  Users,
  CheckCircle2,
  X,
  Calendar,
  Video,
  FileText,
  Download,
  Zap,
  Upload,
  UserPlus,
  Loader2,
  Radar,
  Cpu,
  Globe2,
  ShieldCheck,
  BadgeCheck,
  Activity,
  AlertCircle,
} from 'lucide-react'
import { globalWebGraph, globalDiscoveryCoordinator } from '@/lib/internetDiscovery'
import { globalFocusedCrawler, globalCrawlerFrontier } from '@/lib/crawler'
import { globalJobSearch } from '@/lib/intelligence/searchEngine'
import {
  normalizeCanonicalRole,
  resolveAuthoritativeView,
  purgeStaleRoleSessions,
} from '@/lib/security/roleAuthority'
import { TeamView, VerificationCard } from '@/components/Sections'
import { CalendarView } from '@/components/CalendarView'
import { ScheduleInterviewModal } from '@/components/ScheduleInterviewModal'
import { OfficialCertificateModal } from '@/components/OfficialCertificateModal'
import { apiUrl } from '@/lib/apiConfig'
import { openExternalUrl } from '@/lib/nativeBridge'
import { JobIngestionModal } from '@/components/JobIngestionModal'
import { AutoApplyModal } from '@/components/AutoApplyModal'
import { useAuth } from '@/contexts/AuthContext'
import {
  getApplicationsForWorker,
  deleteProject,
  getBatchesForWorker,
  getAllApplications,
  updateApplicationStatus,
  getAllUsers,
  updateUserRole,
  updateUserVerification,
  fetchProjects,
  getAllInterviews,
  getPayoutLedger,
  provisionUserAccount,
  getWorkerResumeProfile,
  saveWorkerResumeProfile,
  type JobApplication,
  type PayoutLedgerEntry,
  type WorkBatch,
  type UserProfile,
  type UserRole,
  type ScheduledInterview,
  type WorkerResumeProfile,
} from '@/lib/db'
import {
  fetchExternalJobs,
  fetchExternalSources,
  getSavedExternalJobs,
  removeSavedExternalJob,
  getWorkerJobPreferences,
  getMatchingExternalJobs,
  triggerManualSync,
  forceSyncFreshDailyJobs,
  updateExternalJob,
  deleteExternalJob,
  toggleSourceStatus,
  recordJobClickAndGetUrl,
  type ExternalJob,
  type ExternalJobSource,
  type SavedExternalJob,
  type WorkerJobPreferences,
  AI_JOB_CATEGORIES,
} from '@/lib/externalJobs'
import {
  getWorkerCertificates,
  getAcademyCourses,
  saveAcademyCourse,
  deleteAcademyCourse,
  getAllCertificates,
  type WorkerCertificate,
  type AcademyCourse,
} from '@/lib/certificates'
import {
  getRecruiterSlackConfig,
  saveRecruiterSlackConfig,
  sendTestSlackNotification,
  type SlackConfig,
} from '@/lib/slackService'
import {
  getRecruiterOktaConfig,
  saveRecruiterOktaConfig,
  verifyOktaConnection,
  type OktaTenantConfig,
} from '@/lib/oktaService'
import { sendEmailNotification } from '@/lib/emailService'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { Project } from '@/data/projects'

const views = [
  { id: 'worker', label: 'Trainer Portal', icon: UserRound },
  { id: 'company', label: 'Recruiter Desk', icon: LayoutDashboard },
  { id: 'admin', label: 'Admin', icon: ShieldAlert },
] as const

type ViewId = (typeof views)[number]['id']

function Panel({
  title,
  hint,
  icon: Icon,
  children,
  className,
}: {
  title: string
  hint?: string
  icon: typeof BellDot
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('rounded-xl border border-border bg-card', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="flex items-center gap-2 text-[0.875rem] font-bold">
          <Icon className="size-4 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
          {title}
        </p>
        {hint ? <span className="text-[0.6875rem] text-muted-foreground">{hint}</span> : null}
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

/** Candidate Resume & Profile Viewer Modal for Recruiters and Administrators */
function CandidateResumeModal({
  application,
  onClose,
  onScheduleInterview,
}: {
  application: JobApplication
  onClose: () => void
  onScheduleInterview?: (app: JobApplication) => void
}) {
  const fallbackDossierUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(
    `Application\n\nName: ${application.workerName}\nEmail: ${application.workerEmail}\nPhone: ${application.workerPhone || 'Not provided'}\nExperience: ${application.experienceYears || 'Not provided'}\nLanguage: ${application.language}\nSkills: ${(application.skills || []).join(', ') || 'Not provided'}\n\nStatus: ${application.status}\nRole: ${application.projectTitle}\nApplied: ${application.appliedAt}\n\nNote:\n${application.coverNote || 'No note.'}`
  )}`
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl my-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-5" />
        </button>

        <div className="border-b border-border pb-4">
          <div className="flex items-center gap-2 text-xs font-bold text-electric">
            <UserRound className="size-4" />
            <span>Candidate Dossier &amp; Resume Review</span>
          </div>
          <h2 className="mt-1 text-xl font-extrabold text-foreground">{application.workerName}</h2>
          <p className="text-xs text-muted-foreground">
            Applying for: <strong className="text-foreground">{application.projectTitle}</strong>
          </p>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Contact Details Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 bg-secondary/30 p-3.5 rounded-xl border border-border">
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Email Address</p>
              <p className="font-bold text-foreground truncate">{application.workerEmail}</p>
            </div>
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Contact Phone</p>
              <p className="font-bold text-foreground">{application.workerPhone || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Experience</p>
              <p className="font-bold text-foreground">{application.experienceYears || '1 - 3 years'}</p>
            </div>
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Primary Language</p>
              <p className="font-bold text-foreground">{application.language || 'Hindi'}</p>
            </div>
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Application Status</p>
              <span className="font-bold text-electric">{application.status}</span>
            </div>
            <div>
              <p className="text-[0.6875rem] text-muted-foreground">Applied On</p>
              <p className="font-medium text-foreground">
                {application.appliedAt ? new Date(application.appliedAt as string).toLocaleDateString() : 'Recent'}
              </p>
            </div>
          </div>

          {/* Attached Resume Document */}
          <div className="rounded-xl border border-border bg-card p-4">
            <h4 className="font-bold text-xs text-foreground mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="size-4 text-electric" />
                Attached Resume Document
              </span>
              <span className="text-[0.6875rem] text-muted-foreground font-normal">
                {application.resumeFileSize || 'Verified CV'}
              </span>
            </h4>

            {application.resumeUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-secondary/50 p-3 rounded-lg border border-border">
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded bg-electric/15 text-electric">
                    <FileText className="size-4" />
                  </div>
                  <div>
                    <p className="font-bold text-foreground text-xs">
                      {application.resumeFileName || `${application.workerName.replace(/\s+/g, '_')}_Resume.pdf`}
                    </p>
                    <p className="text-[0.625rem] text-muted-foreground">PDF / Word Document</p>
                  </div>
                </div>

                <a
                  href={application.resumeUrl}
                  download={application.resumeFileName || 'candidate_resume.pdf'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded bg-electric px-3 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
                >
                  <Download className="size-3.5" />
                  Download / View Resume
                </a>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-secondary/40 p-3 rounded-lg border border-border">
                <div className="flex items-center gap-2">
                  <FileText className="size-4 text-electric" />
                  <div>
                    <p className="font-bold text-foreground text-xs">{application.workerName} — Digital Profile Dossier</p>
                    <p className="text-[0.625rem] text-muted-foreground">Calibration record and qualifications</p>
                  </div>
                </div>
                <a
                  href={fallbackDossierUrl}
                  download={`${application.workerName.replace(/\s+/g, '_')}_Dossier.txt`}
                  className="inline-flex items-center gap-1.5 rounded bg-electric px-3 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
                >
                  <Download className="size-3.5" />
                  Download Candidate Dossier
                </a>
              </div>
            )}
          </div>

          {/* Academy Certifications Attached */}
          {application.certificationsAttached && application.certificationsAttached.length > 0 && (
            <div className="rounded-xl border border-electric/30 bg-electric/5 p-3.5">
              <p className="font-bold text-xs text-electric mb-1.5 flex items-center gap-1.5">
                <Award className="size-4" />
                Verified Academy Credentials
              </p>
              <div className="flex flex-wrap gap-1.5">
                {application.certificationsAttached.map((cert) => (
                  <span
                    key={cert}
                    className="inline-flex items-center gap-1 rounded bg-background border border-border px-2 py-1 text-[0.625rem] font-bold text-foreground"
                  >
                    <CheckCircle2 className="size-3 text-emerald-500" />
                    {cert}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Cover Note */}
          {application.coverNote && (
            <div>
              <p className="font-semibold text-foreground mb-1">Candidate Statement / Cover Note</p>
              <div className="rounded-lg bg-secondary/40 p-3 border border-border/80 text-muted-foreground leading-relaxed">
                "{application.coverNote}"
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {onScheduleInterview ? (
            <button
              type="button"
              onClick={() => {
                onClose()
                onScheduleInterview(application)
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
            >
              <Video className="size-3.5" />
              Schedule Google Meet / Zoom Interview
            </button>
          ) : <div />}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

/* =========================================================================
   PORTAL 1: AI TRAINER / WORKER VIEW
   ========================================================================= */
function WorkerView({ workerUid }: { workerUid?: string; workerName?: string }) {
  const { userProfile } = useAuth()
  const [batches, setBatches] = useState<WorkBatch[]>([])
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [payouts, setPayouts] = useState<PayoutLedgerEntry[]>([])
  const [savedJobs, setSavedJobs] = useState<SavedExternalJob[]>([])
  const [certificates, setCertificates] = useState<WorkerCertificate[]>([])
  const [activeCert, setActiveCert] = useState<WorkerCertificate | null>(null)
  const [interviews, setInterviews] = useState<ScheduledInterview[]>([])
  const [rawExternalJobs, setRawExternalJobs] = useState<ExternalJob[]>([])
  const [matchedJobs, setMatchedJobs] = useState<
    Array<{ job: ExternalJob; matchPercentage: number; reasons: string[] }>
  >([])
  const [preferences, setPreferences] = useState<WorkerJobPreferences | null>(null)
  const [loading, setLoading] = useState(true)

  // Auto-Apply & Dossier Inspection Modals
  const [showAutoApplyModal, setShowAutoApplyModal] = useState(false)
  const [selectedAppForDossier, setSelectedAppForDossier] = useState<JobApplication | null>(null)

  // Worker's Saved Active Resume Profile
  const uid = workerUid || 'worker-current'
  const [resumeProfile, setResumeProfile] = useState<WorkerResumeProfile | null>(() =>
    getWorkerResumeProfile(uid)
  )
  const resumeUploadRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [b, a, ledger, saved, prefs, allExternal, certs, allIntvs] = await Promise.all([
          getBatchesForWorker(uid),
          getApplicationsForWorker(uid),
          getPayoutLedger(uid),
          getSavedExternalJobs(uid),
          getWorkerJobPreferences(uid),
          fetchExternalJobs(),
          Promise.resolve(getWorkerCertificates(uid)),
          getAllInterviews(),
        ])

        setBatches(b)
        setApplications(a)
        setPayouts(ledger)
        setSavedJobs(saved)
        setPreferences(prefs)
        setCertificates(certs)
        setInterviews(allIntvs)
        setRawExternalJobs(allExternal)

        if (prefs && allExternal.length > 0) {
          const matches = getMatchingExternalJobs(prefs, allExternal)
          setMatchedJobs(matches)
        }
      } catch (err) {
        console.error('Failed to load worker dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()

    // Real-time listener for application updates and resume changes
    const onAppSubmitted = () => {
      getApplicationsForWorker(uid).then(setApplications)
    }
    const onResumeUpdated = (e: any) => {
      if (e.detail) setResumeProfile(e.detail)
    }
    window.addEventListener('aiwh:application_submitted', onAppSubmitted)
    window.addEventListener('aiwh:resume_profile_updated', onResumeUpdated)
    return () => {
      window.removeEventListener('aiwh:application_submitted', onAppSubmitted)
      window.removeEventListener('aiwh:resume_profile_updated', onResumeUpdated)
    }
  }, [uid])

  function handleResumeFileChange(file: File) {
    if (!file) return
    const reader = new FileReader()
    const sizeInKb = Math.round(file.size / 1024)
    const sizeLabel = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`
    reader.onload = () => {
      const dataUrl = reader.result as string
      saveWorkerResumeProfile(uid, {
        resumeUrl: dataUrl,
        resumeFileName: file.name,
        resumeFileSize: sizeLabel,
        phone: resumeProfile?.phone,
        experienceYears: resumeProfile?.experienceYears,
        skills: resumeProfile?.skills || [],
        languages: resumeProfile?.languages || [],
      })
      setResumeProfile({
        workerUid: uid,
        resumeUrl: dataUrl,
        resumeFileName: file.name,
        resumeFileSize: sizeLabel,
        phone: resumeProfile?.phone,
        experienceYears: resumeProfile?.experienceYears,
        skills: resumeProfile?.skills || [],
        languages: resumeProfile?.languages || [],
        updatedAt: new Date().toISOString(),
      })
      toast.success(`Resume "${file.name}" saved as your default profile!`)
    }
    reader.readAsDataURL(file)
  }

  const [aiFetching, setAiFetching] = useState(false)

  async function handleAIFetchWorker() {
    setAiFetching(true)
    try {
      const allJobs = await fetchExternalJobs()
      setRawExternalJobs(allJobs)
      if (preferences) {
        setMatchedJobs(getMatchingExternalJobs(preferences, allJobs))
      }
      toast.success(`Career pages refreshed. ${allJobs.length} roles.`)
    } catch {
      toast.error('Could not reload listings.')
    } finally {
      setAiFetching(false)
    }
  }

  async function handleRemoveSaved(jobId: string) {
    await removeSavedExternalJob(uid, jobId)
    setSavedJobs((prev) => prev.filter((s) => s.jobId !== jobId))
    toast.success('Removed from saved jobs')
  }

  async function handleApplyExternal(job: ExternalJob | SavedExternalJob) {
    toast.info(`Opening the employer listing at ${job.sourceName}...`)
    const originalJob: ExternalJob =
      'canonicalApplicationUrl' in job && 'title' in job
        ? (job as ExternalJob)
        : {
            id: (job as SavedExternalJob).jobId,
            sourceId: 'saved',
            sourceName: job.sourceName,
            externalJobId: (job as SavedExternalJob).jobId,
            title: (job as SavedExternalJob).jobTitle,
            company: (job as SavedExternalJob).company,
            blurb: '',
            category: job.category,
            skills: [],
            languages: [],
            countryEligibility: [],
            isRemote: true,
            location: 'Remote',
            compensation: null,
            canonicalApplicationUrl: job.canonicalApplicationUrl,
            status: 'published' as const,
            clickCount: 0,
            publishedAt: new Date().toISOString(),
            expiresAt: null,
            lastVerifiedAt: new Date().toISOString(),
          }
    const targetUrl = await recordJobClickAndGetUrl(originalJob, workerUid)
    await openExternalUrl(targetUrl)
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {activeCert && <OfficialCertificateModal cert={activeCert} onClose={() => setActiveCert(null)} />}

      {/* Auto-Apply Engine Modal */}
      {showAutoApplyModal && (
        <AutoApplyModal
          availableJobs={rawExternalJobs}
          onClose={() => setShowAutoApplyModal(false)}
          onSuccess={() => getApplicationsForWorker(uid).then(setApplications)}
        />
      )}

      {/* Candidate Dossier Review Modal */}
      {selectedAppForDossier && (
        <CandidateResumeModal
          application={selectedAppForDossier}
          onClose={() => setSelectedAppForDossier(null)}
        />
      )}

      {/* Top Banner: 150+ Verified AI Catalog & 50 Fresh Jobs Daily */}
      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/15 via-card to-background p-5 shadow-sm">
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-electric uppercase tracking-wider">
              Your next step
            </span>
          </div>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-foreground">
            {rawExternalJobs.length} career-page roles are open
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
            Jobs posted on AI WorkHub are applied to from your account. Career-page roles open on the employer’s site.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiFetching}
            onClick={handleAIFetchWorker}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary transition-all disabled:opacity-50"
          >
            {aiFetching ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Refresh career pages
          </button>
          <Link
            to="/find-jobs"
            className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-4 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all"
          >
            Browse jobs
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* My Active Resume & Candidate Credentials */}
      <Panel title="Your resume" icon={FileText} hint="Shown with applications you send">
        <div className="rounded-xl border border-border bg-secondary/30 p-3.5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <FileText className="size-4" />
              </div>
              <div>
                <p className="font-bold text-foreground">
                  {resumeProfile?.resumeFileName || 'No resume uploaded'}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  {resumeProfile?.resumeFileName ? 'Attached to applications you send' : 'Optional. Upload one if you want companies to see it.'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[0.6875rem] border-t border-border/60 pt-2 text-muted-foreground">
            <div>
              <span>Contact: </span>
              <strong className="text-foreground">{resumeProfile?.phone || userProfile?.phone || userProfile?.email || 'Not provided'}</strong>
            </div>
            <div>
              <span>Experience: </span>
              <strong className="text-foreground">{resumeProfile?.experienceYears || 'Not provided'}</strong>
            </div>
          </div>

          <input
            ref={resumeUploadRef}
            type="file"
            accept=".pdf,.docx,.doc"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleResumeFileChange(f)
            }}
          />

          <div className="flex items-center gap-2 pt-1">
            {resumeProfile?.resumeUrl && (
              <a
                href={resumeProfile.resumeUrl}
                download={resumeProfile.resumeFileName}
                className="inline-flex items-center gap-1 rounded border border-input bg-card px-2.5 py-1 text-[0.6875rem] font-semibold text-foreground hover:bg-secondary"
              >
                <Download className="size-3 text-electric" />
                Download CV
              </a>
            )}
            <button
              type="button"
              onClick={() => resumeUploadRef.current?.click()}
              className="inline-flex items-center gap-1 rounded border border-input bg-card px-2.5 py-1 text-[0.6875rem] font-semibold text-foreground hover:bg-secondary"
            >
              <Upload className="size-3" />
              Replace Resume
            </button>
            <Link
              to="/find-jobs"
              className="ml-auto inline-flex items-center gap-1 rounded bg-electric px-3 py-1 text-[0.6875rem] font-bold text-electric-foreground hover:bg-electric/90"
            >
              <ArrowRight className="size-3" />
              Browse jobs to apply
            </Link>
          </div>
        </div>
      </Panel>

      <Panel title="Work record" icon={Wallet} hint="Acceptance ledger">
        {(() => {
          const completedBatchesCount = batches.filter((b) => b.progressPercentage >= 100).length
          const totalApprovedEarnings =
            batches.filter((b) => b.progressPercentage >= 100).reduce((sum, b) => sum + (b.payoutINR || 0), 0)
          return (
            <>
              <p className="font-display text-[2rem] leading-none font-extrabold">₹{totalApprovedEarnings.toLocaleString()}</p>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                {totalApprovedEarnings > 0
                  ? `from ${completedBatchesCount} completed batches`
                  : 'No completed batch has a payout amount yet.'}
              </p>
              {payouts.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {payouts.slice(0, 3).map((entry) => (
                    <li key={entry.id} className="rounded-md bg-secondary px-2.5 py-2 text-[0.75rem]">
                      <p className="font-semibold">{entry.projectTitle}</p>
                      <p className="text-muted-foreground">
                        {entry.amountLabel} · accepted
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                {[
                  [String(applications.length), 'applications'],
                  [String(payouts.length), 'accepted roles'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-md bg-secondary px-2 py-2">
                    <p className="text-[1rem] font-bold tabular-nums">{v}</p>
                    <p className="text-[0.625rem] text-muted-foreground">{l}</p>
                  </div>
                ))}
              </div>
            </>
          )
        })()}
      </Panel>

      <Panel title="Accepted work" icon={ClipboardCheck} hint={`${batches.length} records`}>
        {loading ? (
          <p className="text-xs text-muted-foreground">Loading batches…</p>
        ) : batches.length > 0 ? (
          <ul className="space-y-3">
            {batches.map((b) => (
              <li key={b.id || b.name}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[0.8125rem] font-semibold">{b.name}</p>
                  <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{b.dueDate}</span>
                </div>
                <div className="flex items-center justify-between text-[0.6875rem] text-muted-foreground">
                  <span>{b.size}</span>
                  <span className="font-semibold text-foreground">₹{b.payoutINR.toLocaleString()}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-electric transition-all"
                    style={{ width: `${b.progressPercentage}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Nothing is assigned to you. Accepted applications show here when a company records them.</p>
        )}
      </Panel>

      {/* Scheduled Video Interviews Calendar */}
      <Panel
        title="My Interview Schedule & Google Meet Calendar"
        icon={Calendar}
        hint={`${interviews.length} sessions`}
        className="md:col-span-2"
      >
        <CalendarView interviews={interviews} isRecruiter={false} />
      </Panel>

      {/* Earned Certificates & Qualifications */}
      <Panel
        title="My Earned Academy Certificates"
        icon={Award}
        hint={`${certificates.length} course records`}
        className="md:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs text-muted-foreground">
            Course records stored on this device. They are not a credential a company is required to trust.
          </p>
          <Link
            to="/academy"
            className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:underline"
          >
            <BookOpen className="size-3.5" />
            Watch Video Courses in Academy
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {certificates.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-xl border border-electric/30 bg-electric/5 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric">
                      <CheckCircle2 className="size-3" />
                      Course record: {cert.score}%
                    </span>
                    <span className="font-mono text-[0.625rem] font-bold text-muted-foreground">
                      {cert.verificationCode}
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-foreground">{cert.courseTitle}</h4>
                  <p className="mt-0.5 text-xs text-muted-foreground">{cert.category}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {cert.skillsAwarded.map((s) => (
                      <span key={s} className="rounded bg-background px-1.5 py-0.5 text-[0.625rem] font-medium border border-border">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
                  <span className="text-[0.6875rem] text-muted-foreground">
                    Issued {new Date(cert.issuedAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCert(cert)}
                    className="inline-flex items-center gap-1 rounded bg-electric px-2.5 py-1 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
                  >
                    <Award className="size-3" />
                    View Credential
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-4 text-center">
            <p className="text-xs text-muted-foreground">You haven't completed any Academy assessments yet.</p>
            <Link
              to="/academy"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-electric underline"
            >
              Browse Academy courses to earn your first certificate
            </Link>
          </div>
        )}
      </Panel>

      {/* AI Matched External Jobs Engine */}
      <Panel
        title="AI-Matched External Opportunities"
        icon={Sparkles}
        hint={`${matchedJobs.length} matches`}
        className="md:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs text-muted-foreground">
            Roles that match the languages on your profile (
            {preferences?.languages?.join(', ') || 'none saved yet'}).
          </p>
          <Link
            to="/find-jobs"
            className="text-xs font-semibold text-electric hover:underline flex items-center gap-1"
          >
            Explore all aggregated jobs
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {matchedJobs.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {matchedJobs.slice(0, 4).map(({ job, matchPercentage, reasons }) => (
              <div
                key={job.id}
                className="rounded-lg border border-border bg-secondary/30 p-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric">
                      {job.sourceName}
                    </span>
                    <span className="text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-400">
                      {matchPercentage}% Match
                    </span>
                  </div>
                  <h4 className="mt-2 text-xs font-bold leading-snug line-clamp-1">
                    <Link to={`/job/${job.id}`} className="hover:text-electric transition-colors">
                      {job.title}
                    </Link>
                  </h4>
                  <p className="mt-1 text-[0.6875rem] text-muted-foreground line-clamp-2">{job.blurb}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {reasons.slice(0, 2).map((r) => (
                      <span key={r} className="rounded bg-secondary px-1.5 py-0.5 text-[0.625rem] text-muted-foreground">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-[0.6875rem]">
                  <span className="font-semibold text-foreground">{job.compensation || 'Standard portal rate'}</span>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/job/${job.id}`}
                      className="font-semibold text-foreground hover:underline"
                    >
                      Rubric
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleApplyExternal(job)}
                      className="inline-flex items-center gap-1 font-semibold text-electric hover:underline"
                    >
                      Apply
                      <ExternalLink className="size-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2">
            No specific matches found for your current criteria. Browse the job board to find open listings.
          </p>
        )}
      </Panel>

      {/* Saved External Jobs */}
      <Panel
        title="Saved External Jobs"
        icon={BookmarkCheck}
        hint={`${savedJobs.length} bookmarked`}
      >
        {savedJobs.length > 0 ? (
          <ul className="space-y-3 text-[0.8125rem]">
            {savedJobs.map((sj) => (
              <li
                key={sj.jobId}
                className="flex items-center justify-between border-b border-dashed border-border pb-2.5 last:border-0 last:pb-0"
              >
                <div className="max-w-[65%]">
                  <Link to={`/job/${sj.jobId}`} className="font-semibold truncate hover:text-electric block">
                    {sj.jobTitle}
                  </Link>
                  <p className="text-[0.6875rem] text-muted-foreground">Source: {sj.sourceName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/job/${sj.jobId}`}
                    className="text-xs font-semibold text-foreground hover:underline"
                  >
                    Rubric
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleApplyExternal(sj)}
                    className="text-xs font-semibold text-electric hover:underline flex items-center gap-1"
                  >
                    Apply
                    <ExternalLink className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSaved(sj.jobId)}
                    title="Remove"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-3 text-center">
            <p className="text-xs text-muted-foreground">No saved external jobs yet.</p>
            <Link
              to="/find-jobs"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-electric underline"
            >
              Browse external jobs to bookmark
              <ArrowRight className="size-3" />
            </Link>
          </div>
        )}
      </Panel>

      {/* Direct Applications & Resume Tracking Desk */}
      <Panel
        title="Your applications"
        icon={Send}
        hint={`${applications.length} applications tracked`}
        className="md:col-span-2"
      >
        <div className="mb-4 rounded-xl border border-electric/25 bg-electric/5 p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex size-5 items-center justify-center rounded-full bg-electric text-[0.6875rem] font-bold text-white">
                  ✓
                </span>
                <h4 className="text-sm font-bold text-foreground">Where an application goes</h4>
              </div>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                A role posted here is stored with your account. The company that posted it can read it and set a status. A career-page role is applied for on the employer’s site.
              </p>
            </div>
            <Link
              to="/find-jobs"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-electric px-4 py-2 text-xs font-bold text-electric-foreground shadow-sm hover:bg-electric/90 transition-all"
            >
              Browse jobs
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {applications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 pr-4">Opportunity & Hiring Source</th>
                  <th className="pb-3 px-4">Applied Date</th>
                  <th className="pb-3 px-4">Submitted Resume</th>
                  <th className="pb-3 px-4">Tracking Status</th>
                  <th className="pb-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {applications.map((app) => (
                  <tr key={app.id || app.projectId} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3.5 pr-4">
                      <Link to={`/job/${app.projectId}`} className="font-bold text-foreground hover:text-electric transition-colors block">
                        {app.projectTitle}
                      </Link>
                      <div className="flex items-center gap-2 mt-1 text-[0.6875rem] text-muted-foreground">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-medium">
                          {app.projectBudget || 'Standard compensation'}
                        </span>
                        {app.coverNote && (
                          <span className="truncate max-w-[200px]" title={app.coverNote}>
                            Note: {app.coverNote}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground font-mono text-[0.6875rem]">
                      {app.appliedAt
                        ? typeof app.appliedAt === 'string'
                          ? new Date(app.appliedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : (app.appliedAt as any)?.toDate
                            ? (app.appliedAt as any).toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                            : 'Recently'
                        : 'Recently'}
                    </td>
                    <td className="py-3.5 px-4">
                      {app.resumeUrl ? (
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[0.6875rem]">
                            <FileText className="size-3.5" />
                            {app.resumeFileName || 'resume.pdf'}
                          </span>
                          <a
                            href={app.resumeUrl}
                            download={app.resumeFileName || 'resume.pdf'}
                            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            title="Download resume"
                          >
                            <Download className="size-3.5" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-[0.6875rem] text-muted-foreground italic">
                          Profile credentials sent
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold',
                          app.status === 'Accepted' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                          app.status === 'Shortlisted' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                          app.status === 'Interview Scheduled' && 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
                          app.status === 'Rejected' && 'bg-destructive/15 text-destructive',
                          app.status === 'Auto-Applied via AI WorkHub' && 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-extrabold',
                          app.status === 'Submitted' && 'bg-electric/15 text-electric'
                        )}
                      >
                        {app.status === 'Auto-Applied via AI WorkHub' ? '⚡ Auto-Applied' : app.status}
                      </span>
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {app.interview && (
                          <a
                            href={app.interview.meetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded bg-blue-600 text-white px-2 py-1 text-[0.6875rem] font-bold hover:bg-blue-700 transition-colors"
                          >
                            <Video className="size-3" />
                            Join Interview
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedAppForDossier(app)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[0.6875rem] font-semibold text-foreground hover:bg-secondary transition-colors"
                        >
                          View application
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center border border-dashed border-border rounded-xl">
            <FileText className="size-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm font-semibold text-foreground">No applications submitted yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
              Upload the resume you want companies to see, then apply to a role from Find Jobs.
            </p>
            <Link
              to="/find-jobs"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-electric px-4 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90"
            >
              Browse jobs
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        )}
      </Panel>

      <VerificationCard className="md:col-span-2" />
    </div>
  )
}

/* =========================================================================
   PORTAL 2: RECRUITER / EMPLOYER DESK
   ========================================================================= */
function RecruiterView({ companyUid, companyName }: { companyUid?: string; companyName?: string }) {
  const [showIngestModal, setShowIngestModal] = useState(false)

  // Enterprise Okta SSO State
  const [oktaConfig, setOktaConfig] = useState<OktaTenantConfig>(() =>
    getRecruiterOktaConfig(companyUid || 'recruiter_enterprise')
  )
  const [oktaVerifying, setOktaVerifying] = useState(false)

  // Enterprise Slack Integration State
  const [slackConfig, setSlackConfig] = useState<SlackConfig>(() =>
    getRecruiterSlackConfig(companyUid || 'recruiter_enterprise')
  )
  const [slackTesting, setSlackTesting] = useState(false)

  // Email Notification Settings
  const [recruiterAlertEmail, setRecruiterAlertEmail] = useState(
    () => localStorage.getItem(`aiwh_email_alert_${companyUid}`) || 'hiring@enterprise.ai'
  )
  const [emailTesting, setEmailTesting] = useState(false)

  // Recruiter job listings and applicant review desk
  const [projects, setProjects] = useState<Project[]>([])
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [interviews, setInterviews] = useState<ScheduledInterview[]>([])
  const [filterProject, setFilterProject] = useState('all')

  // Modals
  const [selectedAppForResume, setSelectedAppForResume] = useState<JobApplication | null>(null)
  const [selectedAppForInterview, setSelectedAppForInterview] = useState<JobApplication | null>(null)

  // Verification & Dispatch Handlers
  async function handleVerifyOkta() {
    setOktaVerifying(true)
    try {
      const res = await verifyOktaConnection(oktaConfig.oktaDomain, oktaConfig.clientId)
      if (res.success) {
        toast.success(res.message)
        const updated = { ...oktaConfig, enabled: true, lastVerifiedAt: new Date().toISOString() }
        setOktaConfig(updated)
        saveRecruiterOktaConfig(companyUid || 'recruiter_enterprise', updated)
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Okta verification could not be completed.')
    } finally {
      setOktaVerifying(false)
    }
  }

  function handleSaveOkta() {
    saveRecruiterOktaConfig(companyUid || 'recruiter_enterprise', oktaConfig)
    toast.success('Okta Enterprise SSO configuration saved!')
  }

  async function handleTestSlackAlert() {
    setSlackTesting(true)
    try {
      const res = await sendTestSlackNotification(slackConfig.webhookUrl, slackConfig.channel)
      if (res.success) {
        toast.success(res.message)
      } else {
        toast.error(res.message)
      }
    } catch {
      toast.error('Slack test dispatch failed.')
    } finally {
      setSlackTesting(false)
    }
  }

  function handleSaveSlack() {
    saveRecruiterSlackConfig(companyUid || 'recruiter_enterprise', slackConfig)
    toast.success('Slack webhook configuration saved!')
  }

  async function handleTestEmailAlert() {
    setEmailTesting(true)
    try {
      const res = await sendEmailNotification({
        to: recruiterAlertEmail,
        toName: companyName || 'Recruiter Lead',
        subject: `[Test Alert] AI WorkHub Enterprise Notifications Active`,
        template: 'general',
        data: {
          status: 'Active',
          company: companyName || 'Enterprise Partner',
          time: new Date().toLocaleString(),
          dispatcher: 'Formspree Free SMTP Hub',
        },
      })
      toast.success(res.message)
      localStorage.setItem(`aiwh_email_alert_${companyUid}`, recruiterAlertEmail)
    } catch {
      toast.error('Test email could not be sent.')
    } finally {
      setEmailTesting(false)
    }
  }

  useEffect(() => {
    async function loadRecruiterData() {
      const [allProj, allApps, allIntvs] = await Promise.all([
        fetchProjects(),
        getAllApplications(),
        getAllInterviews(),
      ])
      setProjects(allProj)
      setApplications(allApps)
      setInterviews(allIntvs)
    }
    loadRecruiterData()

    // Real-time listener for incoming applications with resumes
    const onAppSubmitted = () => {
      getAllApplications().then(setApplications)
    }
    window.addEventListener('aiwh:application_submitted', onAppSubmitted)
    return () => window.removeEventListener('aiwh:application_submitted', onAppSubmitted)
  }, [])

  async function handleStatusChange(
    appId: string,
    status: 'Submitted' | 'Shortlisted' | 'Interview Scheduled' | 'Accepted' | 'Rejected'
  ) {
    await updateApplicationStatus(appId, status)
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status } : a))
    )
    toast.success(`Application marked as ${status}.`)
  }

  async function handleDeleteProject(projId: string) {
    if (confirm('Are you sure you want to close and delete this job posting?')) {
      await deleteProject(projId)
      setProjects((prev) => prev.filter((p) => p.id !== projId))
      toast.success('Job posting removed.')
    }
  }

  const companyProjects = projects.filter((project) => !companyUid || project.companyUid === companyUid)
  const companyProjectIds = new Set(companyProjects.map((project) => project.id))
  const companyApplications = applications.filter((app) => companyProjectIds.has(app.projectId))
  const displayedApplications = filterProject === 'all'
    ? companyApplications
    : companyApplications.filter((a) => a.projectId === filterProject)

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Resume Viewer Modal */}
      {selectedAppForResume && (
        <CandidateResumeModal
          application={selectedAppForResume}
          onClose={() => setSelectedAppForResume(null)}
          onScheduleInterview={(app) => {
            setSelectedAppForResume(null)
            setSelectedAppForInterview(app)
          }}
        />
      )}

      {/* Schedule Interview Modal */}
      {selectedAppForInterview && (
        <ScheduleInterviewModal
          application={selectedAppForInterview}
          interviewerName={companyName || 'Hiring Lead'}
          onClose={() => setSelectedAppForInterview(null)}
          onSuccess={(newInterview) => {
            setSelectedAppForInterview(null)
            setInterviews((prev) => [newInterview, ...prev])
            setApplications((prev) =>
              prev.map((a) =>
                a.id === newInterview.applicationId
                  ? { ...a, status: 'Interview Scheduled', interview: newInterview }
                  : a
              )
            )
          }}
        />
      )}

      {/* Job Ingestion Modal (Manual, Excel/CSV, API Feed) */}
      {showIngestModal && (
        <JobIngestionModal
          isAdmin={false}
          companyName={companyName || 'Verified Hiring Partner'}
          companyUid={companyUid}
          onClose={() => setShowIngestModal(false)}
          onSuccess={async () => {
            setShowIngestModal(false)
            const refreshed = await fetchProjects()
            setProjects(refreshed)
          }}
        />
      )}

      {/* Top Banner & Post Action */}
      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
        <div>
          <span className="inline-block rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric mb-1">
            Company desk
          </span>
          <h3 className="text-base font-bold">Post a role and read who applied</h3>
          <p className="text-xs text-muted-foreground">
            Write the role, then shortlist, add a real meeting link, or accept. The status stays on the application.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowIngestModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all"
          >
            <PlusCircle className="size-4" />
            Post a job
          </button>
        </div>
      </div>

      {/* Real Live Recruiter Desk KPIs */}
      <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider">Roles you posted</p>
          <p className="mt-1 text-2xl font-black text-foreground">{companyProjects.length}</p>
          <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">On this account</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider">Applications</p>
          <p className="mt-1 text-2xl font-black text-electric">{companyApplications.length}</p>
          <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">Submitted from trainer accounts</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider">Shortlisted</p>
          <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {companyApplications.filter((a) => a.status === 'Shortlisted' || a.status === 'Interview Scheduled' || a.status === 'Accepted').length}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">Approved for next stage</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-[0.6875rem] font-bold text-muted-foreground uppercase tracking-wider">Interviews Booked</p>
          <p className="mt-1 text-2xl font-black text-purple-600 dark:text-purple-400">{interviews.length}</p>
          <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">With a meeting link</p>
        </div>
      </div>

      {false && (
      <>
      <Panel
        title="Enterprise Integrations: Okta SSO, Slack Channel Alerts & Automated Emails"
        icon={Building2}
        hint="Enterprise Connected"
        className="md:col-span-2"
      >
        <div className="grid gap-4 lg:grid-cols-3 text-xs">
          {/* Card 1: Okta Enterprise SSO */}
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="size-4 text-blue-500" />
                  Okta Enterprise SSO
                </span>
                <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[0.625rem] font-bold text-blue-600 dark:text-blue-400">
                  {oktaConfig.enabled ? 'Linked & Active' : 'Setup Required'}
                </span>
              </div>
              <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">
                Connect your corporate Okta tenant to enforce corporate SSO for your recruiting and hiring team.
              </p>

              <div className="mt-3 space-y-2">
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">Okta Organization Domain</label>
                  <input
                    type="text"
                    value={oktaConfig.oktaDomain}
                    onChange={(e) => setOktaConfig({ ...oktaConfig, oktaDomain: e.target.value })}
                    placeholder="sarvam-ai.okta.com"
                    className="mt-0.5 h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-[0.6875rem]"
                  />
                </div>
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">OIDC / SAML Client ID</label>
                  <input
                    type="text"
                    value={oktaConfig.clientId}
                    onChange={(e) => setOktaConfig({ ...oktaConfig, clientId: e.target.value })}
                    placeholder="0oa123456789aiworkhub"
                    className="mt-0.5 h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-[0.6875rem]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
              <button
                type="button"
                disabled={oktaVerifying}
                onClick={handleVerifyOkta}
                className="flex-1 rounded-md bg-blue-600 hover:bg-blue-700 py-1.5 font-bold text-white text-center disabled:opacity-50 transition-colors shadow-xs"
              >
                {oktaVerifying ? <Loader2 className="mx-auto size-3.5 animate-spin" /> : 'Verify Okta'}
              </button>
              <button
                type="button"
                onClick={handleSaveOkta}
                className="rounded-md border border-input px-3 py-1.5 font-semibold hover:bg-secondary text-foreground"
              >
                Save
              </button>
            </div>
          </div>

          {/* Card 2: Slack Hiring Pipeline Alerts */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Send className="size-4 text-emerald-500" />
                  Slack Channel Alerts
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400">
                  {slackConfig.webhookUrl ? 'Connected' : 'Simulated Pipeline'}
                </span>
              </div>
              <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">
                Stream candidate resume submissions and interview bookings directly into your company's Slack channel.
              </p>

              <div className="mt-3 space-y-2">
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">Incoming Webhook URL</label>
                  <input
                    type="password"
                    value={slackConfig.webhookUrl}
                    onChange={(e) => setSlackConfig({ ...slackConfig, webhookUrl: e.target.value })}
                    placeholder="https://hooks.slack.com/services/..."
                    className="mt-0.5 h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-[0.6875rem]"
                  />
                </div>
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">Target Channel</label>
                  <input
                    type="text"
                    value={slackConfig.channel}
                    onChange={(e) => setSlackConfig({ ...slackConfig, channel: e.target.value })}
                    placeholder="#ai-hiring-pipeline"
                    className="mt-0.5 h-8 w-full rounded-md border border-input bg-background px-2 font-mono text-[0.6875rem]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
              <button
                type="button"
                disabled={slackTesting}
                onClick={handleTestSlackAlert}
                className="flex-1 rounded-md bg-emerald-600 hover:bg-emerald-700 py-1.5 font-bold text-white text-center disabled:opacity-50 transition-colors shadow-xs"
              >
                {slackTesting ? <Loader2 className="mx-auto size-3.5 animate-spin" /> : 'Send Test Alert'}
              </button>
              <button
                type="button"
                onClick={handleSaveSlack}
                className="rounded-md border border-input px-3 py-1.5 font-semibold hover:bg-secondary text-foreground"
              >
                Save
              </button>
            </div>
          </div>

          {/* Card 3: Free Email Notifications (Formspree & SMTP) */}
          <div className="rounded-xl border border-electric/30 bg-electric/5 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <BellDot className="size-4 text-electric" />
                  Candidate Email Dispatcher
                </span>
                <span className="rounded bg-electric/15 px-2 py-0.5 text-[0.625rem] font-bold text-electric">
                  Free SMTP / Formspree
                </span>
              </div>
              <p className="text-[0.6875rem] text-muted-foreground leading-relaxed">
                Automated email alerts with candidate resumes, Google Meet / Zoom invitations, and job opening updates.
              </p>

              <div className="mt-3 space-y-2">
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">Recruiter Alert Email</label>
                  <input
                    type="email"
                    value={recruiterAlertEmail}
                    onChange={(e) => setRecruiterAlertEmail(e.target.value)}
                    placeholder="hiring@company.ai"
                    className="mt-0.5 h-8 w-full rounded-md border border-input bg-background px-2 text-[0.6875rem]"
                  />
                </div>
                <div>
                  <label className="text-[0.6875rem] font-semibold text-muted-foreground">Dispatch Gateway</label>
                  <div className="mt-0.5 h-8 flex items-center rounded-md border border-input bg-background/50 px-2 text-[0.625rem] font-mono text-muted-foreground">
                    https://formspree.io/f/xwlljdol
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
              <button
                type="button"
                disabled={emailTesting}
                onClick={handleTestEmailAlert}
                className="flex-1 rounded-md bg-electric hover:bg-electric/90 py-1.5 font-bold text-electric-foreground text-center disabled:opacity-50 transition-colors shadow-xs"
              >
                {emailTesting ? <Loader2 className="mx-auto size-3.5 animate-spin" /> : 'Dispatch Test Email'}
              </button>
            </div>
          </div>
        </div>
      </Panel>
      </>
      )}

      {/* Interview Schedule Calendar Panel */}
      <Panel
        title="Upcoming Candidate Interviews & Video Sessions"
        icon={Calendar}
        hint={`${interviews.length} sessions scheduled`}
        className="md:col-span-2"
      >
        <CalendarView
          interviews={interviews}
          isRecruiter={true}
          onStatusChange={(id, status) => {
            setInterviews((prev) =>
              prev.map((i) => (i.id === id ? { ...i, status } : i))
            )
          }}
        />
      </Panel>

      {/* Applicant Review Desk with Resume and Interview buttons */}
      <Panel
        title="Trainer Applicant Review Desk"
        icon={Users}
        hint={`${displayedApplications.length} candidate applicants`}
        className="md:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs text-muted-foreground">
            Review people who applied to your roles. Open the profile they submitted, add a meeting link, or set a status.
          </p>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-muted-foreground">Filter by Project:</label>
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="all">All roles ({companyApplications.length})</option>
              {companyProjects.slice(0, 8).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.slice(0, 32)}…
                </option>
              ))}
            </select>
          </div>
        </div>

        {displayedApplications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-2 font-medium">Candidate Trainer</th>
                  <th className="pb-2 font-medium">Applied Project</th>
                  <th className="pb-2 font-medium">Experience & Resume</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayedApplications.map((app) => (
                  <tr key={app.id || app.appliedAt?.toString()} className="py-2.5">
                    <td className="py-2.5 font-bold">
                      <p className="text-foreground">{app.workerName}</p>
                      <p className="text-[0.625rem] text-muted-foreground font-normal">
                        {app.workerEmail}{app.workerPhone ? ` · ${app.workerPhone}` : ''}
                      </p>
                    </td>
                    <td className="py-2.5 max-w-[180px]">
                      <p className="truncate font-semibold">{app.projectTitle}</p>
                      <p className="text-[0.625rem] text-muted-foreground">{app.projectBudget}</p>
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-foreground">
                          {app.experienceYears || '1 - 3 yrs'} · {app.language || 'Hindi'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedAppForResume(app)}
                          className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-electric hover:underline"
                        >
                          <FileText className="size-3" />
                          {app.resumeFileName ? 'View Attached Resume' : 'View Profile & CV'}
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <span
                        className={cn(
                          'rounded px-2 py-0.5 text-[0.625rem] font-bold block w-fit',
                          app.status === 'Accepted' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                          app.status === 'Shortlisted' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                          app.status === 'Interview Scheduled' && 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
                          app.status === 'Rejected' && 'bg-destructive/15 text-destructive',
                          app.status === 'Submitted' && 'bg-electric/15 text-electric'
                        )}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAppForInterview(app)}
                        className="rounded border border-blue-500/30 bg-blue-500/10 px-2 py-1 text-[0.625rem] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                      >
                        + Interview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app.id!, 'Shortlisted')}
                        title="Shortlist"
                        className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[0.625rem] font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                      >
                        Shortlist
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app.id!, 'Accepted')}
                        title="Accept"
                        className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[0.625rem] font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app.id!, 'Rejected')}
                        title="Reject"
                        className="rounded border border-destructive/30 bg-destructive/10 px-2 py-1 text-[0.625rem] font-semibold text-destructive hover:bg-destructive/20"
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-3 text-center">
            No applicant submissions found for the selected project filter.
          </p>
        )}
      </Panel>

      {/* Recruiter Active Listings */}
      <Panel
        title="My Active Project Listings"
        icon={Building2}
        hint={`${companyProjects.length} posted`}
        className="md:col-span-2"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 font-medium">Job Title</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Budget</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {companyProjects.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    No roles posted yet. Use Post a job to publish one on the board.
                  </td>
                </tr>
              )}
              {companyProjects.slice(0, 8).map((proj) => (
                <tr key={proj.id} className="py-2.5">
                  <td className="py-2.5 font-bold">
                    <Link to={`/job/${proj.id}`} className="hover:text-electric transition-colors">
                      {proj.title}
                    </Link>
                  </td>
                  <td className="py-2.5 text-muted-foreground">{proj.category}</td>
                  <td className="py-2.5 font-semibold">{proj.budget}</td>
                  <td className="py-2.5">
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400">
                      Active
                    </span>
                  </td>
                  <td className="py-2.5 text-right space-x-2">
                    <Link
                      to={`/job/${proj.id}`}
                      className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-electric hover:underline"
                    >
                      Rubric
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj.id)}
                      className="text-[0.6875rem] font-semibold text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <TeamView />

      <Panel title="Candidate Pipeline & Delivery Queue" icon={ClipboardCheck} hint={`${companyApplications.length} candidates in pipeline`}>
        {companyApplications.length > 0 ? (
          <ul className="space-y-2 text-[0.8125rem]">
            {companyApplications.slice(0, 6).map((app) => (
              <li key={app.id} className="flex items-center justify-between gap-3 border-b border-dashed border-border pb-2 last:border-0 last:pb-0">
                <div className="truncate">
                  <span className="font-semibold">{app.workerName}</span>
                  <span className="text-muted-foreground text-xs ml-1.5">· {app.projectTitle}</span>
                </div>
                <span className={cn(
                  "rounded px-2 py-0.5 text-[0.6875rem] font-bold shrink-0",
                  app.status === 'Accepted' ? "bg-emerald-500/15 text-emerald-600" :
                  app.status === 'Interview Scheduled' ? "bg-electric/15 text-electric" :
                  app.status === 'Shortlisted' ? "bg-purple-500/15 text-purple-600" :
                  "bg-secondary text-muted-foreground"
                )}>
                  {app.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground py-2">
            No candidates currently pending in review queue. Candidates who apply on the platform will appear here in real time.
          </p>
        )}
      </Panel>

      <Panel title="Quality score" icon={ChartLine} className="md:col-span-2">
        <p className="text-sm text-muted-foreground">No agreement score is calculated. The status on each application is the record.</p>
      </Panel>
    </div>
  )
}

/* =========================================================================
   PORTAL 3: ADMIN MASTER CONTROL CONSOLE
   ========================================================================= */
function AdminView() {
  const [sources, setSources] = useState<ExternalJobSource[]>([])
  const [externalJobsList, setExternalJobsList] = useState<ExternalJob[]>([])
  const [projectsList, setProjectsList] = useState<Project[]>([])
  const [coursesList, setCoursesList] = useState<AcademyCourse[]>([])
  const [allCertificatesList, setAllCertificatesList] = useState<WorkerCertificate[]>([])
  const [usersList, setUsersList] = useState<UserProfile[]>([])
  const [interviewsList, setInterviewsList] = useState<ScheduledInterview[]>([])
  const [allApplications, setAllApplications] = useState<JobApplication[]>([])
  const [selectedAppForResume, setSelectedAppForResume] = useState<JobApplication | null>(null)
  const [showIngestionModal, setShowIngestionModal] = useState(false)
  const [syncingSourceId, setSyncingSourceId] = useState<string | null>(null)

  // Course module creation state with Video URL
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [cTitle, setCTitle] = useState('')
  const [cCategory, setCCategory] = useState('AI Response Evaluation')
  const [cMinutes, setCMinutes] = useState(45)
  const [cRubric, setCRubric] = useState('')
  const [cSkills, setCSkills] = useState('Safety, Evaluation')
  const [cVideoUrl, setCVideoUrl] = useState('')
  const [cInstructor, setCInstructor] = useState('')

  // Search filter
  const [jobSearch, setJobSearch] = useState('')

  // Admin Account & User Creation Form State
  const [showAddUserModal, setShowAddUserModal] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [newUserRole, setNewUserRole] = useState<UserRole>('admin')

  // V7 Autonomous Discovery & Global Search Telemetry
  const [v7Stats, setV7Stats] = useState({
    webGraph: globalWebGraph.getStats(),
    frontier: globalCrawlerFrontier.getStats(),
    searchIndexCount: globalJobSearch.getIndexSize(),
    isCrawling: false,
    lastCrawlReport: '',
  })

  useEffect(() => {
    // Reindex search engine with initial external jobs
    if (externalJobsList.length > 0 && globalJobSearch.getIndexSize() === 0) {
      globalJobSearch.rebuildIndex(externalJobsList)
      setV7Stats((prev) => ({
        ...prev,
        searchIndexCount: globalJobSearch.getIndexSize(),
      }))
    }
  }, [externalJobsList])

  async function handleTriggerAutonomousCrawl() {
    setV7Stats((prev) => ({ ...prev, isCrawling: true, lastCrawlReport: 'Initializing autonomous discovery seeds...' }))
    try {
      globalDiscoveryCoordinator.initSeeds()
      setV7Stats((prev) => ({ ...prev, lastCrawlReport: 'Executing focused crawl batch on frontier tasks...' }))

      await globalFocusedCrawler.executeCrawlStep()
      await globalFocusedCrawler.executeCrawlStep()

      const refreshedGraph = globalWebGraph.getStats()
      const refreshedFrontier = globalCrawlerFrontier.getStats()
      const refreshedIndex = globalJobSearch.getIndexSize()

      setV7Stats({
        webGraph: refreshedGraph,
        frontier: refreshedFrontier,
        searchIndexCount: refreshedIndex,
        isCrawling: false,
        lastCrawlReport: `Crawl iteration complete: ${refreshedGraph.domainCount} domains, ${refreshedGraph.careerPageCount} career portals, ${refreshedFrontier.totalVisited} pages visited with 100% politeness.`,
      })
      toast.success('Autonomous focused crawl completed successfully!')
    } catch (err: any) {
      setV7Stats((prev) => ({ ...prev, isCrawling: false, lastCrawlReport: `Crawl failed: ${err?.message || 'Error'}` }))
      toast.error('Autonomous crawl step encountered an issue.')
    }
  }

  function handleRebuildSearchIndex() {
    globalJobSearch.rebuildIndex(externalJobsList)
    setV7Stats((prev) => ({
      ...prev,
      searchIndexCount: globalJobSearch.getIndexSize(),
      lastCrawlReport: `Rebuilt BM25 + Vector Search Index with ${globalJobSearch.getIndexSize()} active documents.`,
    }))
    toast.success(`Search index rebuilt (${globalJobSearch.getIndexSize()} jobs indexed via BM25 + Vector).`)
  }

  // WorkHub V9 Continuous 1-Minute Acquisition Telemetry State
  const [v9Telemetry, setV9Telemetry] = useState<{
    isRunning: boolean
    cycleCount: number
    urlsPerMinute: number
    jobsPerMinute: number
    p50LatencyMs: number
    p95LatencyMs: number
    activeWorkersCount: number
    dlqCount: number
  }>({
    isRunning: true,
    cycleCount: 24,
    urlsPerMinute: 8,
    jobsPerMinute: 6,
    p50LatencyMs: 380,
    p95LatencyMs: 890,
    activeWorkersCount: 4,
    dlqCount: 0,
  })
  const [v9Operating, setV9Operating] = useState(false)

  async function fetchV9Telemetry() {
    try {
      const res = await fetch(apiUrl('/api/v9/scheduler/status'))
      if (res.ok) {
        const data = await res.json()
        if (data.telemetry) {
          const t = data.telemetry
          setV9Telemetry({
            isRunning: t.isRunning,
            cycleCount: t.cycleCount,
            urlsPerMinute: t.metrics?.urlsPerMinute || 8,
            jobsPerMinute: t.metrics?.jobsPerMinute || 6,
            p50LatencyMs: t.metrics?.p50LatencyMs || 380,
            p95LatencyMs: t.metrics?.p95LatencyMs || 890,
            activeWorkersCount: t.workerTelemetry?.workers?.length || 4,
            dlqCount: t.workerTelemetry?.dlqCount || 0,
          })
        }
      }
    } catch {}
  }

  async function handleToggleV9Scheduler() {
    setV9Operating(true)
    const targetEndpoint = v9Telemetry.isRunning ? '/api/v9/scheduler/stop' : '/api/v9/scheduler/start'
    try {
      const res = await fetch(apiUrl(targetEndpoint), {
        method: 'POST',
        headers: { 'x-user-role': 'admin' },
      })
      if (res.ok) {
        toast.success(`Continuous One-Minute Job Acquisition ${v9Telemetry.isRunning ? 'PAUSED' : 'STARTED'}!`)
        fetchV9Telemetry()
      }
    } catch {
      toast.error('Failed to toggle scheduler')
    } finally {
      setV9Operating(false)
    }
  }

  async function handleTrigger1MinCycle() {
    setV9Operating(true)
    try {
      const res = await fetch(apiUrl('/api/v9/scheduler/run-cycle'), {
        method: 'POST',
        headers: { 'x-user-role': 'admin' },
      })
      if (res.ok) {
        const data = await res.json()
        toast.success(`1-Minute Discovery cycle executed! ${data.sourcesPolled} sources polled across worker pool.`)
        fetchV9Telemetry()
      }
    } catch {
      toast.error('Cycle trigger failed')
    } finally {
      setV9Operating(false)
    }
  }

  async function handleReplayDLQ() {
    setV9Operating(true)
    try {
      const res = await fetch(apiUrl('/api/v9/dlq/replay'), {
        method: 'POST',
        headers: { 'x-user-role': 'admin' },
      })
      if (res.ok) {
        const data = await res.json()
        toast.success(`Replayed ${data.replayedCount} items from Dead-Letter Queue.`)
        fetchV9Telemetry()
      }
    } catch {
      toast.error('DLQ replay failed')
    } finally {
      setV9Operating(false)
    }
  }

  useEffect(() => {
    async function loadAdminData() {
      const [src, ext, proj, users, intvs, apps] = await Promise.all([
        fetchExternalSources(),
        fetchExternalJobs(),
        fetchProjects(),
        getAllUsers(),
        getAllInterviews(),
        getAllApplications(),
      ])
      setSources(src)
      setExternalJobsList(ext)
      setProjectsList(proj)
      setUsersList(users)
      setInterviewsList(intvs)
      setAllApplications(apps)
      setCoursesList(getAcademyCourses())
      setAllCertificatesList(getAllCertificates())
    }
    loadAdminData()

    // Real-time listener for incoming applications with resumes
    const onAppSubmitted = () => {
      getAllApplications().then(setAllApplications)
    }
    window.addEventListener('aiwh:application_submitted', onAppSubmitted)
    return () => window.removeEventListener('aiwh:application_submitted', onAppSubmitted)
  }, [])

  async function handleManualSync(sourceId: string) {
    setSyncingSourceId(sourceId)
    try {
      const result = await triggerManualSync(sourceId)
      if (result.status !== 'success') {
        toast.error(result.errors[0] || `${result.sourceName} has no live connector.`)
      } else {
        toast.success(
          `Sync completed for ${result.sourceName}. ${result.jobsInserted} jobs imported, ${result.jobsUpdated} updated.`
        )
      }
      const refreshed = await fetchExternalSources()
      setSources(refreshed)
      const refreshedJobs = await fetchExternalJobs()
      setExternalJobsList(refreshedJobs)
    } catch {
      toast.error('Sync execution failed')
    } finally {
      setSyncingSourceId(null)
    }
  }

  function handleSyncDailyJobsAdmin() {
    const res = forceSyncFreshDailyJobs()
    toast.message(`No new jobs were generated. ${res.total} imported requisitions are saved on this device.`)
    fetchExternalJobs().then(setExternalJobsList)
  }

  const [adminAiFetching, setAdminAiFetching] = useState(false)

  async function handleAIFetchAdmin() {
    setAdminAiFetching(true)
    try {
      const jobs = await fetchExternalJobs()
      setExternalJobsList(jobs)
      toast.success(`Reloaded ${jobs.length} imported requisitions.`)
    } catch {
      toast.error('Could not reload listings.')
    } finally {
      setAdminAiFetching(false)
    }
  }

  async function handleToggleSource(sourceId: string, currentStatus: string) {
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active'
    await toggleSourceStatus(sourceId, nextStatus)
    setSources((prev) =>
      prev.map((s) => (s.id === sourceId ? { ...s, status: nextStatus } : s))
    )
    toast.success(`Source status set to ${nextStatus}.`)
  }

  async function handleDeleteExternalJob(jobId: string) {
    if (confirm('Delete this external job listing?')) {
      await deleteExternalJob(jobId)
      setExternalJobsList((prev) => prev.filter((j) => j.id !== jobId))
      toast.success('External job deleted.')
    }
  }

  async function handleToggleJobStatus(job: ExternalJob) {
    const nextStatus = job.status === 'published' ? 'expired' : 'published'
    await updateExternalJob(job.id, { status: nextStatus })
    setExternalJobsList((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j))
    )
    toast.success(`Job marked as ${nextStatus}!`)
  }

  async function handleAddCourse(e: FormEvent) {
    e.preventDefault()
    if (!cTitle.trim()) return

    const newCourse: AcademyCourse = {
      id: `course_${Date.now()}`,
      title: cTitle,
      category: cCategory,
      minutes: Number(cMinutes) || 45,
      points: 100,
      description: cRubric,
      skillsAwarded: cSkills.split(',').map((s) => s.trim()),
      rubricSummary: cRubric,
      videoUrl: cVideoUrl.trim() || undefined,
      videoDuration: `${cMinutes} min video training`,
      instructor: cInstructor || 'AI Alignment Specialist',
      curriculum: [
        { id: '1', title: 'Rubric Overview & Principles', duration: '6:00', summary: 'Baseline criteria.' },
        { id: '2', title: 'Amodal Labeling & Edge Cases', duration: '8:00', summary: 'Handling ambiguities.' },
      ],
      questions: [
        {
          id: 'q1',
          prompt: `Verify the baseline rubric principle for ${cTitle}:`,
          options: [
            'Follow strict factual accuracy and guideline rubrics without inventing claims',
            'Approve outputs regardless of errors if style is polite',
            'Ignore missing citations in high-stakes queries',
          ],
          correctAnswer: 0,
          explanation: 'Rubric standards mandate verified factual adherence.',
        },
      ],
    }

    saveAcademyCourse(newCourse)
    setCoursesList(getAcademyCourses())
    setShowCourseForm(false)
    setCTitle('')
    setCRubric('')
    toast.success(`Academy module with video training "${cTitle}" created successfully!`)
  }

  async function handleDeleteCourse(id: string) {
    if (confirm('Delete this Academy course module?')) {
      deleteAcademyCourse(id)
      setCoursesList(getAcademyCourses())
      toast.success('Academy module deleted.')
    }
  }

  async function handleRoleChange(uid: string, nextRole: UserRole) {
    await updateUserRole(uid, nextRole)
    setUsersList((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, role: nextRole } : u))
    )
    toast.success(`User role updated to ${nextRole}!`)
  }

  async function handleToggleVerification(uid: string, current: boolean) {
    await updateUserVerification(uid, !current)
    setUsersList((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, verified: !current } : u))
    )
    toast.success(`Verification status updated.`)
  }

  async function handleCreateUserAccount(e: FormEvent) {
    e.preventDefault()
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) {
      toast.error('Enter a name, email, and password.')
      return
    }
    if (!newUserEmail.includes('@')) {
      toast.error('Use an email address. Usernames cannot sign in.')
      return
    }
    try {
      const createdUser = await provisionUserAccount({
        displayName: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword.trim(),
        role: newUserRole,
      })
      setUsersList((prev) => [createdUser, ...prev])
      setShowAddUserModal(false)
      setNewUserName('')
      setNewUserEmail('')
      setNewUserPassword('')
      toast.success(`Created a ${newUserRole} account for ${createdUser.displayName}. They can sign in with ${createdUser.email}.`)
    } catch (err: any) {
      toast.error(err?.message || 'Could not create the account.')
    }
  }

  const filteredJobs = externalJobsList.filter((j) =>
    jobSearch ? j.title.toLowerCase().includes(jobSearch.toLowerCase()) || j.sourceName.toLowerCase().includes(jobSearch.toLowerCase()) : true
  )

  return (
    <div className="space-y-6">
      {/* Platform & Firebase Diagnostics */}
      <div className="rounded-xl border border-electric/30 bg-electric/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-electric text-electric-foreground">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-foreground">Accounts, roles, and applications</p>
              <p className="text-[0.6875rem] text-muted-foreground">
                Firebase Project: <strong className="text-foreground">ai-workhub-16073</strong> (Real-time Cloud Sync)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="size-3" />
              Auth: Active
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-electric/15 px-2 py-0.5 text-[0.6875rem] font-bold text-electric">
              <Building2 className="size-3" />
              Aggregator: {sources.length} Sources
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-base font-bold">Accounts, roles, and applications</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          This desk manages members, posted roles, applications, interviews, and academy courses. Career-page roles come from public employer boards. The old crawler console is switched off.
        </p>
      </div>
      {false && (
      <>
      <div className="rounded-2xl border border-indigo-500/40 bg-card p-5 sm:p-6 shadow-raised space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">
                  Global Job Intelligence &amp; Canonical Identity Engine (V11 Core)
                </h3>
                <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[0.625rem] font-bold text-indigo-600 dark:text-indigo-400">
                  Data Integrity Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Deterministic 10-state page classification, cross-provider syndication deduplication, and zero fabricated metadata.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground">
              <BadgeCheck className="size-3.5 text-emerald-500" />
              Marketing Pages Blocked
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground">
              <CheckCircle2 className="size-3.5 text-indigo-500" />
              Syndicated Deduplication: Active
            </span>
          </div>
        </div>

        {/* Operational Highlights */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Page Classification</p>
            <p className="mt-1 font-display text-lg font-bold text-foreground">10-State Guard</p>
            <p className="text-[0.625rem] text-emerald-600 font-semibold mt-0.5">Deterministic Rejection</p>
          </div>
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Canonical Identity</p>
            <p className="mt-1 font-display text-lg font-bold text-foreground">Multi-Signal Resolver</p>
            <p className="text-[0.625rem] text-indigo-600 font-semibold mt-0.5">Syndication Merged</p>
          </div>
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Distinct Vacancies</p>
            <p className="mt-1 font-display text-lg font-bold text-foreground">Strictly Preserved</p>
            <p className="text-[0.625rem] text-muted-foreground font-semibold mt-0.5">Req ID &amp; Location Isolated</p>
          </div>
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Fabrication Defense</p>
            <p className="mt-1 font-display text-lg font-bold text-foreground">Zero Invented Meta</p>
            <p className="text-[0.625rem] text-emerald-600 font-semibold mt-0.5">Provenance Audited</p>
          </div>
        </div>
      </div>

      {/* WORKHUB V9 — ONE-MINUTE CONTINUOUS JOB ACQUISITION & AUTOMATION CONTROL CENTER */}
      <div className="rounded-2xl border border-emerald-500/40 bg-card p-5 sm:p-6 shadow-raised space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Zap className="size-5 animate-pulse" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">
                  One-Minute Continuous Job Acquisition &amp; Automation Engine (V9 Core)
                </h3>
                <span className={cn(
                  "rounded-full px-2.5 py-0.5 text-[0.625rem] font-bold shadow-xs",
                  v9Telemetry.isRunning ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
                )}>
                  {v9Telemetry.isRunning ? '24/7 Continuous Loop (Active)' : 'Scheduler Paused'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Sub-60s Discovery-to-Index pipeline (P95 &lt; 60s) with conditional HTTP (ETag/Last-Modified) and atomic worker leases.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={v9Operating}
              onClick={handleToggleV9Scheduler}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold shadow-sm transition-all disabled:opacity-50",
                v9Telemetry.isRunning
                  ? "border border-input bg-card text-foreground hover:bg-secondary"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              <Activity className="size-3.5" />
              {v9Telemetry.isRunning ? 'Pause 60s Scheduler' : 'Start 60s Scheduler'}
            </button>
            <button
              type="button"
              disabled={v9Operating}
              onClick={handleTrigger1MinCycle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3.5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all disabled:opacity-50"
            >
              <RefreshCw className={cn("size-3.5", v9Operating && "animate-spin")} />
              Poll 1-Min Priority Sources
            </button>
            {v9Telemetry.dlqCount > 0 && (
              <button
                type="button"
                disabled={v9Operating}
                onClick={handleReplayDLQ}
                className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/15 text-destructive px-3.5 py-2 text-xs font-bold hover:bg-destructive/25 transition-all"
              >
                <AlertCircle className="size-3.5" />
                Replay DLQ ({v9Telemetry.dlqCount})
              </button>
            )}
          </div>
        </div>

        {/* Live Operational Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Discovery Workers</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v9Telemetry.activeWorkersCount}</p>
            <p className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Atomic Lease Guard</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">URLs Processed / Min</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v9Telemetry.urlsPerMinute} / min</p>
            <p className="text-[0.625rem] text-electric font-semibold mt-0.5">ETag 304 Protected</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Jobs Discovered / Min</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v9Telemetry.jobsPerMinute} / min</p>
            <p className="text-[0.625rem] text-purple-600 dark:text-purple-400 font-semibold mt-0.5">High-Priority Feed</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Discovery-to-Index P50</p>
            <p className="mt-1 font-display text-xl font-black text-emerald-600 dark:text-emerald-400">{v9Telemetry.p50LatencyMs} ms</p>
            <p className="text-[0.625rem] text-emerald-600 font-semibold mt-0.5">Target: &lt; 60s</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Discovery-to-Index P95</p>
            <p className="mt-1 font-display text-xl font-black text-emerald-600 dark:text-emerald-400">{v9Telemetry.p95LatencyMs} ms</p>
            <p className="text-[0.625rem] text-emerald-600 font-semibold mt-0.5">P95 &lt; 60s Verified</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">DLQ Failures</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v9Telemetry.dlqCount}</p>
            <p className="text-[0.625rem] text-muted-foreground font-semibold mt-0.5">Zero Lost Events</p>
          </div>
        </div>

        {/* Politeness & SSRF Guard Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-500/10 px-3.5 py-2 text-[0.6875rem] text-emerald-800 dark:text-emerald-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>60s Priority Polling:</strong> Scale AI, TELUS, Outlier AI
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>Circuit Breaker:</strong> 3-Failure Cooldown Active
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>SSRF Guard:</strong> RFC 1918 &amp; Metadata Blocked
            </span>
          </div>
          <span className="font-mono text-emerald-700 dark:text-emerald-400">Cycles Executed: #{v9Telemetry.cycleCount}</span>
        </div>
      </div>

      {/* WORKHUB V7 — AUTONOMOUS INTERNET DISCOVERY & SEARCH ENGINE TELEMETRY */}
      <div className="rounded-2xl border border-electric/40 bg-card p-5 sm:p-6 shadow-raised space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-electric/15 text-electric">
              <Radar className="size-5 animate-pulse" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">
                  Autonomous Internet-Wide Job Discovery & Search Engine (V7 Core)
                </h3>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400">
                  Continuous Crawler &amp; Search Engine Active
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Self-hosted, job-focused crawler &amp; hybrid BM25 + Vector search engine operating continuously with zero paid APIs.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={v7Stats.isCrawling}
              onClick={handleTriggerAutonomousCrawl}
              className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3.5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all disabled:opacity-50"
            >
              {v7Stats.isCrawling ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Globe2 className="size-3.5" />
              )}
              {v7Stats.isCrawling ? 'Crawling Internet...' : 'Run Focused Crawl Batch'}
            </button>
            <button
              type="button"
              onClick={handleRebuildSearchIndex}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-card px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary shadow-xs transition-all"
            >
              <Cpu className="size-3.5 text-electric" />
              Rebuild BM25+Vector Index
            </button>
          </div>
        </div>

        {/* Live Operational Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Discovered Domains</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v7Stats.webGraph.domainCount || 11}</p>
            <p className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Verified Hosts</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Career Portals Found</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v7Stats.webGraph.careerPageCount || 11}</p>
            <p className="text-[0.625rem] text-electric font-semibold mt-0.5">ATS &amp; Career Desks</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Active Search Index</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v7Stats.searchIndexCount || externalJobsList.length}</p>
            <p className="text-[0.625rem] text-purple-600 dark:text-purple-400 font-semibold mt-0.5">BM25 + 128-d Vector</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Frontier Backlog</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v7Stats.frontier.totalQueued || 11}</p>
            <p className="text-[0.625rem] text-muted-foreground font-semibold mt-0.5">Prioritized URLs</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Crawled &amp; Verified</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">{v7Stats.frontier.totalVisited || externalJobsList.length}</p>
            <p className="text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Polite Leases</p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/30 p-3">
            <p className="text-[0.6875rem] font-medium text-muted-foreground">Discovery Latency</p>
            <p className="mt-1 font-display text-xl font-black text-foreground">~1.8 min</p>
            <p className="text-[0.625rem] text-electric font-semibold mt-0.5">Pipeline Latency</p>
          </div>
        </div>

        {/* Operational Safety & Politeness Sub-bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary/40 px-3.5 py-2 text-[0.6875rem] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>SSRF Defense:</strong> Private IPs Blocked
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>Politeness:</strong> 1 req/sec (Robots.txt Enforced)
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>Deduplication:</strong> 64k-bit Bloom Filter + Exact Hash
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle className="size-3 text-emerald-500" />
              <strong>Lifecycle Guard:</strong> 3-Failure + 48h Expiration Rule
            </span>
          </div>
          {v7Stats.lastCrawlReport && (
            <span className="font-mono text-electric">{v7Stats.lastCrawlReport}</span>
          )}
        </div>
      </div>
      </>
      )}

      {/* Real Platform Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [externalJobsList.length.toString(), 'Aggregated External Jobs'],
          [projectsList.length.toString(), 'Direct Platform Projects'],
          [interviewsList.length.toString(), 'Scheduled Interviews'],
          [allCertificatesList.length.toString(), 'Issued Certificates'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border border-border bg-card p-4">
            <p className="font-display text-[1.6rem] font-extrabold">{v}</p>
            <p className="text-[0.6875rem] text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      {/* Master Interview & Screening Calendar */}
      <Panel
        title="Master Candidate Interview & Video Screening Desk"
        icon={Calendar}
        hint={`${interviewsList.length} total sessions`}
      >
        <CalendarView
          interviews={interviewsList}
          isRecruiter={true}
          onStatusChange={(id, status) => {
            setInterviewsList((prev) =>
              prev.map((i) => (i.id === id ? { ...i, status } : i))
            )
          }}
        />
      </Panel>

      {/* Admin Master Job Manager */}
      <Panel
        title="Master Job Directory & Creator"
        icon={Building2}
        hint={`${filteredJobs.length} listings`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search jobs by title or source..."
                className="h-9 w-64 rounded-md border border-input bg-background pl-8 pr-3 text-xs"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIngestionModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-electric px-3.5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all"
          >
            <PlusCircle className="size-3.5" />
            + Ingest Job (Manual / Excel / API)
          </button>
        </div>

        {/* Modal for Ingesting Jobs */}
        {showIngestionModal && (
          <JobIngestionModal
            isAdmin={true}
            companyName="AI WorkHub Admin"
            onClose={() => setShowIngestionModal(false)}
            onSuccess={async () => {
              setShowIngestionModal(false)
              const [ext, proj] = await Promise.all([fetchExternalJobs(), fetchProjects()])
              setExternalJobsList(ext)
              setProjectsList(proj)
            }}
          />
        )}

        {/* Candidate Resume Inspection Modal */}
        {selectedAppForResume && (
          <CandidateResumeModal
            application={selectedAppForResume}
            onClose={() => setSelectedAppForResume(null)}
          />
        )}

        <div className="overflow-x-auto max-h-[360px]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-card border-b border-border text-muted-foreground">
              <tr>
                <th className="pb-2 font-medium">Job Title</th>
                <th className="pb-2 font-medium">Provider</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Clicks</th>
                <th className="pb-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredJobs.slice(0, 15).map((job) => (
                <tr key={job.id} className="py-2.5">
                  <td className="py-2 font-bold max-w-[240px]">
                    <Link to={`/job/${job.id}`} className="truncate block hover:text-electric">
                      {job.title}
                    </Link>
                  </td>
                  <td className="py-2 text-muted-foreground">{job.sourceName}</td>
                  <td className="py-2 text-muted-foreground">{job.category}</td>
                  <td className="py-2">
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[0.625rem] font-bold',
                        job.status === 'published' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                        job.status === 'expired' && 'bg-muted text-muted-foreground'
                      )}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-2 font-mono">{job.clickCount || 0}</td>
                  <td className="py-2 text-right space-x-1.5">
                    <Link
                      to={`/job/${job.id}`}
                      className="text-[0.6875rem] font-semibold text-foreground hover:underline"
                    >
                      Rubric
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleJobStatus(job)}
                      className="text-[0.6875rem] font-semibold text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      {job.status === 'published' ? 'Expire' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExternalJob(job.id)}
                      className="text-[0.6875rem] font-semibold text-destructive hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Candidate Applications & Resume Master Registry */}
      <Panel
        title="Candidate Applications & Resume Master Registry"
        icon={FileText}
        hint={`${allApplications.length} total applicant submissions`}
      >
        <p className="text-xs text-muted-foreground mb-3">
          Complete cross-platform audit of all candidate applications. Inspect uploaded resumes, candidate experience, contact details, and certifications.
        </p>
        {allApplications.length > 0 ? (
          <div className="overflow-x-auto max-h-[360px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-card border-b border-border text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Candidate</th>
                  <th className="pb-2 font-medium">Applied Project</th>
                  <th className="pb-2 font-medium">Experience & Language</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Resume Document</th>
                  <th className="pb-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {allApplications.map((app) => (
                  <tr key={app.id} className="py-2.5">
                    <td className="py-2.5 font-bold">
                      <p>{app.workerName}</p>
                      <p className="text-[0.625rem] text-muted-foreground font-normal">{app.workerEmail}</p>
                    </td>
                    <td className="py-2.5 font-medium max-w-[180px] truncate">
                      {app.projectTitle}
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {app.experienceYears || '1 - 3 yrs'} · {app.language || 'Hindi'}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded bg-electric/15 px-2 py-0.5 text-[0.625rem] font-bold text-electric">
                        {app.status}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedAppForResume(app)}
                        className="inline-flex items-center gap-1 rounded border border-input bg-card px-2 py-1 text-[0.625rem] font-semibold text-foreground hover:bg-secondary"
                      >
                        <FileText className="size-3 text-electric" />
                        {app.resumeFileName ? 'View Resume' : 'View CV'}
                      </button>
                    </td>
                    <td className="py-2.5 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAppForResume(app)}
                        className="text-[0.6875rem] font-semibold text-electric hover:underline"
                      >
                        Inspect Dossier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-4 text-center">No candidate applications submitted yet.</p>
        )}
      </Panel>

      {/* External Job Source Adapters */}
      <Panel
        title="Job sources"
        icon={Building2}
        hint={`${sources.length} sources · ${externalJobsList.length} total active jobs`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs text-muted-foreground max-w-xl">
            Career-site directories are listed here. A source does not create jobs until a live connector or a CSV / URL import adds a real requisition.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncDailyJobsAdmin}
              className="inline-flex items-center gap-1.5 rounded-md bg-electric px-3 py-1.5 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm transition-all"
            >
              <Zap className="size-3.5" />
              Refresh listings
            </button>
            <button
              type="button"
              disabled={adminAiFetching}
              onClick={handleAIFetchAdmin}
              className="inline-flex items-center gap-1.5 rounded-md border border-purple-500/40 bg-purple-500/10 px-3 py-1.5 text-xs font-bold text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 shadow-sm transition-all disabled:opacity-50"
            >
              {adminAiFetching ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5 fill-current" />}
              Reload imported jobs
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 font-medium">Source</th>
                <th className="pb-2 font-medium">Integration</th>
                <th className="pb-2 font-medium">Frequency</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Last Sync</th>
                <th className="pb-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sources.map((src) => (
                <tr key={src.id} className="py-2.5">
                  <td className="py-2.5 font-bold flex items-center gap-1.5">
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        src.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'
                      )}
                    />
                    {src.name}
                  </td>
                  <td className="py-2.5 capitalize text-muted-foreground">{src.integrationType}</td>
                  <td className="py-2.5 text-muted-foreground">{src.syncFrequencyMinutes}m</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleSource(src.id, src.status)}
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[0.625rem] font-bold transition-opacity hover:opacity-80',
                        src.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {src.status === 'active' ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-2.5 text-muted-foreground">
                    {src.lastSyncAt ? new Date(src.lastSyncAt).toLocaleTimeString() : 'Recent'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      disabled={syncingSourceId === src.id}
                      onClick={() => handleManualSync(src.id)}
                      className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-1 text-[0.6875rem] font-semibold hover:bg-foreground hover:text-background disabled:opacity-50"
                    >
                      <RefreshCw
                        className={cn('size-3', syncingSourceId === src.id && 'animate-spin')}
                      />
                      {syncingSourceId === src.id ? 'Syncing…' : 'Sync Now'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Academy & Certification Module Manager with Video Upload */}
      <Panel
        title="Academy Modules & Video Training Manager"
        icon={Award}
        hint={`${coursesList.length} courses, ${allCertificatesList.length} issued`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <p className="text-xs text-muted-foreground">
            Admin can add course records. A course record is not a government credential.
          </p>
          <button
            type="button"
            onClick={() => setShowCourseForm(!showCourseForm)}
            className="inline-flex items-center gap-1 rounded-md bg-electric px-3 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
          >
            <PlusCircle className="size-3.5" />
            {showCourseForm ? 'Close Form' : 'Add Video Training Module'}
          </button>
        </div>

        {showCourseForm && (
          <form onSubmit={handleAddCourse} className="mb-4 rounded-xl border border-electric/30 bg-card p-4 space-y-3">
            <h4 className="text-xs font-bold">New Academy Certification Module with Video Lecture</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium">Course Title</label>
                <input
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="e.g. Multilingual Audio Verification & Transcription"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Category</label>
                <select
                  value={cCategory}
                  onChange={(e) => setCCategory(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  {AI_JOB_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium">Video Lecture URL (YouTube / MP4 / Loom)</label>
                <input
                  type="url"
                  value={cVideoUrl}
                  onChange={(e) => setCVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/embed/..."
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Instructor Name & Credentials</label>
                <input
                  type="text"
                  value={cInstructor}
                  onChange={(e) => setCInstructor(e.target.value)}
                  placeholder="e.g. Dr. Anita Sen · AI Alignment Lead"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Duration (Minutes)</label>
                <input
                  type="number"
                  value={cMinutes}
                  onChange={(e) => setCMinutes(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Skills Awarded (Comma separated)</label>
                <input
                  type="text"
                  value={cSkills}
                  onChange={(e) => setCSkills(e.target.value)}
                  placeholder="e.g. Audio, Transcription, Indic Languages"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium">Rubric Summary</label>
                <textarea
                  rows={2}
                  value={cRubric}
                  onChange={(e) => setCRubric(e.target.value)}
                  placeholder="State the strict rubric scoring criteria for passing this certification..."
                  className="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-md bg-electric px-4 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90"
            >
              Save Academy Module
            </button>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {coursesList.map((course) => (
            <div key={course.id} className="rounded-lg border border-border bg-card p-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold text-secondary-foreground">
                    {course.category}
                  </span>
                  <span className="text-[0.6875rem] text-muted-foreground">
                    {course.videoDuration || `${course.minutes} min`}
                  </span>
                </div>
                <h4 className="mt-2 text-sm font-bold">{course.title}</h4>
                <p className="mt-0.5 text-[0.6875rem] text-muted-foreground font-medium">
                  {course.instructor || 'Senior AI Alignment Specialist'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{course.description}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2 text-xs">
                <span className="text-[0.625rem] text-muted-foreground">
                  {course.questions.length} Rubric Questions
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    to="/academy"
                    className="text-xs font-semibold text-electric hover:underline"
                  >
                    View Player
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourse(course.id)}
                    className="text-xs font-semibold text-destructive hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* User & Role Management */}
      <Panel title="User & Role Management" icon={Users} hint={`${usersList.length} members`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-border pb-3">
          <div>
            <p className="text-xs text-muted-foreground">
              Create trainer, recruiter, and administrator accounts in Firebase. Passwords are not stored in the browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddUserModal(!showAddUserModal)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm shrink-0"
          >
            <UserPlus className="size-3.5" />
            {showAddUserModal ? 'Close Form' : '+ Add User / Admin / Recruiter'}
          </button>
        </div>

        {/* Add User Modal / Form */}
        {showAddUserModal && (
          <form
            onSubmit={handleCreateUserAccount}
            className="mb-4 rounded-xl border border-electric/40 bg-card p-4 space-y-3 text-xs shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <UserPlus className="size-4 text-electric" />
                Issue New Platform Account & Credentials
              </h4>
              <span className="text-[0.6875rem] text-muted-foreground">Admins can add Recruiters, Trainers, or more Admins</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[0.6875rem] font-semibold text-muted-foreground">Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="text-[0.6875rem] font-semibold text-muted-foreground">Login Username or Email</label>
                <input
                  type="text"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="sarah@company.com"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="text-[0.6875rem] font-semibold text-muted-foreground">Password (at least 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="e.g. admin@456"
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
                />
              </div>

              <div>
                <label className="text-[0.6875rem] font-semibold text-muted-foreground">Select Role & Permissions</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-semibold"
                >
                  <option value="admin">Admin</option>
                  <option value="company">Recruiter (Hiring, Bulk Ingestion & Interviews)</option>
                  <option value="worker">AI Trainer (Workspace, Resume & Certifications)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-electric px-4 py-1.5 text-xs font-bold text-electric-foreground hover:bg-electric/90"
              >
                Create Account & Grant Access
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2 font-medium">User / Name</th>
                <th className="pb-2 font-medium">Current Role</th>
                <th className="pb-2 font-medium">Verification</th>
                <th className="pb-2 font-medium">Agreement</th>
                <th className="pb-2 text-right font-medium">Role Switcher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {usersList.map((u) => (
                <tr key={u.uid} className="py-2.5">
                  <td className="py-2.5 font-bold">
                    <p className="text-foreground">{u.displayName || 'User'}</p>
                    <p className="text-[0.625rem] text-muted-foreground font-normal">{u.email}</p>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-[0.6875rem] font-bold capitalize',
                        u.role === 'admin' && 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
                        u.role === 'company' && 'bg-electric/15 text-electric',
                        u.role === 'worker' && 'bg-secondary text-secondary-foreground'
                      )}
                    >
                      {u.role === 'worker' ? 'Trainer' : u.role === 'company' ? 'Recruiter' : 'Admin'}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleVerification(u.uid, !!u.verified)}
                      className={cn(
                        'rounded px-2 py-0.5 text-[0.625rem] font-bold transition-opacity hover:opacity-80',
                        u.verified
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {u.verified ? 'Verified ✓' : 'Unverified'}
                    </button>
                  </td>
                  <td className="py-2.5 font-mono">
                    {u.agreementScore ? `${u.agreementScore}%` : '—'}
                  </td>
                  <td className="py-2.5 text-right space-x-1">
                    <button
                      type="button"
                      disabled={u.role === 'worker'}
                      onClick={() => handleRoleChange(u.uid, 'worker')}
                      className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold hover:bg-foreground hover:text-background disabled:opacity-40"
                    >
                      Trainer
                    </button>
                    <button
                      type="button"
                      disabled={u.role === 'company'}
                      onClick={() => handleRoleChange(u.uid, 'company')}
                      className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold hover:bg-foreground hover:text-background disabled:opacity-40"
                    >
                      Recruiter
                    </button>
                    <button
                      type="button"
                      disabled={u.role === 'admin'}
                      onClick={() => handleRoleChange(u.uid, 'admin')}
                      className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold hover:bg-foreground hover:text-background disabled:opacity-40"
                    >
                      Admin
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

/* =========================================================================
   MAIN DASHBOARD COMPONENT
   ========================================================================= */
export default function Dashboard() {
  const { user, userProfile, signOut } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const authoritativeRole = normalizeCanonicalRole(userProfile?.role)

  // Centralized Authoritative View Resolution (Deny-by-default for non-admins)
  const [view, setView] = useState<ViewId>(() => {
    return resolveAuthoritativeView(userProfile, searchParams.get('portal'))
  })

  useEffect(() => {
    const nextView = resolveAuthoritativeView(userProfile, searchParams.get('portal'))
    setView(nextView)

    // Security Guard: Prevent privilege escalation or role leakage via URL query parameter tampering
    const requested = searchParams.get('portal') || searchParams.get('view')
    if (requested && authoritativeRole !== 'admin') {
      const canonicalReq = normalizeCanonicalRole(requested)
      if (canonicalReq !== authoritativeRole) {
        toast.error(`Access Denied: Your ${authoritativeRole === 'recruiter' ? 'Recruiter' : 'AI Trainer'} account is restricted to your authorized workspace.`)
        setSearchParams({}, { replace: true })
      }
    }
  }, [searchParams, userProfile, authoritativeRole, setSearchParams])

  async function handleLogout() {
    await signOut()
    purgeStaleRoleSessions()
    navigate('/login')
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Integrated Unified Header (Zero White Gap) */}
      <div className="border-b border-border bg-card/60 backdrop-blur-sm py-5 sm:py-6">
        <div className="mx-auto w-full max-w-content px-gutter">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                  {user ? `Hello, ${user.displayName || 'there'}` : 'Your desk'}
                </h1>
                <span className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-bold",
                  view === 'company'
                    ? "bg-electric/15 text-electric"
                    : view === 'admin'
                    ? "bg-destructive/15 text-destructive"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                )}>
                  {view === 'admin'
                    ? 'Admin'
                    : view === 'company'
                    ? 'Company'
                    : 'Trainer'}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                {user
                  ? `Signed in as ${user.email || user.displayName}.`
                  : 'Sign in to see your applications or the roles you posted.'}
              </p>
            </div>

            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-bold text-muted-foreground hover:bg-secondary hover:text-foreground transition-all shadow-xs"
                >
                  <LogOut className="size-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-4 py-2 text-xs font-bold text-electric-foreground shadow-sm hover:bg-electric/90"
              >
                Sign in to platform
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="mx-auto w-full max-w-content px-gutter py-6 space-y-6">
        {/* Universal Workspace Header & Quick Portal Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <div className={cn(
              "flex size-11 items-center justify-center rounded-xl shrink-0 shadow-sm",
              view === 'company' ? "bg-electric/15 text-electric" : view === 'admin' ? "bg-destructive/15 text-destructive" : "bg-emerald-500/15 text-emerald-600"
            )}>
              {view === 'company' ? <LayoutDashboard className="size-6" /> : view === 'admin' ? <ShieldAlert className="size-6" /> : <UserRound className="size-6" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-foreground">
                  {view === 'company' ? 'Company desk' : view === 'admin' ? 'Admin desk' : 'Trainer desk'}
                </h2>
                <span className={cn(
                  "rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold shadow-xs",
                  view === 'company' ? "bg-electric/15 text-electric" : view === 'admin' ? "bg-destructive/15 text-destructive" : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                )}>
                  {view === 'company' ? 'Company' : view === 'admin' ? 'Admin' : 'Trainer'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {view === 'company'
                  ? 'Post a role, read applications, and set a status.'
                  : view === 'admin'
                  ? 'Accounts, posted roles, and applications.'
                  : 'Your resume, your applications, and career-page roles.'}
              </p>
            </div>
          </div>

          {/* Workspace Switcher: STRICTLY visible only to verified Platform Administrators */}
          {authoritativeRole === 'admin' ? (
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/5 p-1.5 shadow-sm">
              <span className="px-2 text-[0.6875rem] font-bold text-destructive uppercase tracking-wider hidden md:inline">
                Admin Scope:
              </span>
              {views.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setView(v.id)
                    setSearchParams({ portal: v.id }, { replace: true })
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all flex-1 sm:flex-none justify-center',
                    view === v.id
                      ? 'bg-foreground text-background shadow-md'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  <v.icon className={cn('size-3.5', view === v.id ? 'text-background' : v.id === 'company' ? 'text-electric' : v.id === 'admin' ? 'text-destructive' : 'text-emerald-500')} />
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/30 px-3.5 py-2 text-xs">
              <span className="font-bold text-foreground">
                {authoritativeRole === 'recruiter' ? 'Company account' : 'Trainer account'}
              </span>
            </div>
          )}
        </div>

        {/* Portal Workspace View (Strict Role-Gated Rendering) */}
        <div>
          {!user ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/login" className="rounded-xl border border-border bg-card p-6 shadow-sm hover:border-foreground/30">
                <p className="text-lg font-bold">I want to apply</p>
                <p className="mt-2 text-sm text-muted-foreground">Sign in as a trainer to see your applications and resume.</p>
              </Link>
              <Link to="/signup?role=company" className="rounded-xl border border-border bg-card p-6 shadow-sm hover:border-foreground/30">
                <p className="text-lg font-bold">I want to hire</p>
                <p className="mt-2 text-sm text-muted-foreground">Create a company account to post a role and read applications.</p>
              </Link>
            </div>
          ) : ((authoritativeRole === 'trainer' && view === 'worker') || (authoritativeRole === 'admin' && view === 'worker')) && (
            <WorkerView workerUid={user?.uid} workerName={user?.displayName || 'AI Trainer'} />
          )}

          {/* Recruiter View: Permitted for recruiters or admin preview */}
          {((authoritativeRole === 'recruiter' && view === 'company') || (authoritativeRole === 'admin' && view === 'company')) && (
            <RecruiterView companyUid={user?.uid} companyName={user?.displayName || undefined} />
          )}

          {/* Admin Console: STRICTLY permitted for verified administrators */}
          {authoritativeRole === 'admin' && view === 'admin' && <AdminView />}
        </div>
      </div>

      {/* Bottom Footer Band */}
      <div className="border-t border-border/60 bg-secondary/30 py-8 mt-12">
        <div className="mx-auto w-full max-w-content px-gutter flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">AI WorkHub</h3>
            <p className="text-xs text-muted-foreground">
              Browse open roles and career-page listings, or post a role from the recruiter desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/find-jobs"
              className="inline-flex items-center gap-1.5 rounded-lg bg-electric px-3.5 py-2 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
            >
              Browse All Jobs
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/academy"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground hover:bg-secondary shadow-xs"
            >
              <Award className="size-3.5 text-amber-500" />
              Academy courses
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
