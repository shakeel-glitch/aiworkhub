import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Languages,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { fetchExternalJobs, recordJobClickAndGetUrl, saveExternalJob, removeSavedExternalJob, getSavedExternalJobs, type ExternalJob } from '@/lib/externalJobs'
import { categories as sampleProjects, type Project } from '@/data/projects'
import { fetchProjects } from '@/lib/db'
import { useAuth } from '@/contexts/AuthContext'
import { ApplyJobModal } from '@/components/ApplyJobModal'
import { openExternalUrl } from '@/lib/nativeBridge'
import { toast } from 'sonner'
import { SITE_ORIGIN } from '@/components/Meta'

export default function JobDetail() {
  const { jobId } = useParams<{ jobId: string }>()
  const { user } = useAuth()

  const [externalJob, setExternalJob] = useState<ExternalJob | null>(null)
  const [internalProject, setInternalProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [isSaved, setIsSaved] = useState(false)
  const [applied, setApplied] = useState(false)
  const [showApplyModal, setShowApplyModal] = useState(false)
  const [isSample, setIsSample] = useState(false)

  useEffect(() => {
    async function load() {
      if (!jobId) return
      setLoading(true)

      try {
        // Check external jobs first
        const allExternal = await fetchExternalJobs()
        const foundExt = allExternal.find((j) => j.id === jobId)

        if (foundExt) {
          setExternalJob(foundExt)
          setIsSample(false)
          document.title = `${foundExt.title} — ${foundExt.sourceName} | AI WorkHub`
        } else {
          const liveProjects = await fetchProjects()
          const foundLive = liveProjects.find((p) => p.id === jobId)
          const foundSample = foundLive ? null : sampleProjects.find((p) => p.id === jobId)
          const foundInt = foundLive || foundSample
          if (foundInt) {
            setInternalProject(foundInt)
            setIsSample(Boolean(foundSample))
            document.title = `${foundInt.title} | AI WorkHub`
          }
        }

        if (user) {
          const saved = await getSavedExternalJobs(user.uid)
          setIsSaved(saved.some((s) => s.jobId === jobId))
        }
      } catch (err) {
        console.error('Failed to load job details:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [jobId, user])

  async function handleApplyExternal() {
    if (!externalJob) return
    toast.info(`Opening the employer listing at ${externalJob.sourceName}...`)
    const targetUrl = await recordJobClickAndGetUrl(externalJob, user?.uid)
    await openExternalUrl(targetUrl)
  }

  async function handleToggleSave() {
    if (!externalJob) return
    if (!user) {
      toast.info('Please sign in to save jobs.')
      return
    }

    if (isSaved) {
      await removeSavedExternalJob(user.uid, externalJob.id)
      setIsSaved(false)
      toast.success('Removed from saved jobs')
    } else {
      await saveExternalJob(user.uid, externalJob)
      setIsSaved(true)
      toast.success('Job saved to your dashboard bookmarks!')
    }
  }

  function handleShare() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Job listing link copied to clipboard!')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-electric" />
        <span className="ml-2 text-sm text-muted-foreground">Loading this role…</span>
      </div>
    )
  }

  if (!externalJob && !internalProject) {
    return (
      <div className="mx-auto max-w-xl py-20 px-gutter text-center">
        <h2 className="text-2xl font-bold">Opportunity Not Found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This job listing may have expired or been filled by the source provider.
        </p>
        <Link
          to="/find-jobs"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-electric px-4 py-2 text-sm font-semibold text-electric-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to all AI jobs
        </Link>
      </div>
    )
  }

  const job = externalJob || {
    id: internalProject!.id,
    sourceId: 'ai-workhub',
    sourceName: 'AI WorkHub Direct',
    externalJobId: internalProject!.id,
    title: internalProject!.title,
    company: internalProject!.companyName || 'Posted on AI WorkHub',
    blurb: internalProject!.blurb,
    description: internalProject!.blurb,
    category: internalProject!.category as any,
    skills: internalProject!.skills,
    languages: [internalProject!.language],
    countryEligibility: ['India', 'Global'],
    isRemote: true,
    location: 'Remote',
    compensation: internalProject!.budget,
    canonicalApplicationUrl: '#',
    status: 'published' as const,
    clickCount: 0,
    publishedAt: internalProject!.posted,
    expiresAt: null,
    lastVerifiedAt: new Date().toISOString(),
  }

  const postedTime = Date.parse(String(job.publishedAt || ''))
  const jobPosting = !isSample
    ? {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: job.title,
        description: job.blurb,
        hiringOrganization: {
          '@type': 'Organization',
          name: job.company,
        },
        ...(job.isRemote ? { jobLocationType: 'TELECOMMUTE' } : {}),
        ...(Number.isFinite(postedTime) ? { datePosted: new Date(postedTime).toISOString().slice(0, 10) } : {}),
        url: job.canonicalApplicationUrl.startsWith('https://')
          ? job.canonicalApplicationUrl
          : `${SITE_ORIGIN}/job/${job.id}`,
        directApply: !externalJob,
      }
    : null

  return (
    <main className="py-10">
      {jobPosting && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPosting) }} />
      )}
      <div className="mx-auto w-full max-w-content px-gutter">
        {/* Back Link */}
        <Link
          to="/find-jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="size-3.5" />
          Back to job directory
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Main Job Details */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-raised sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-electric/15 px-3 py-1 text-xs font-bold text-electric">
                    <Building2 className="size-3.5" />
                    Employer: {job.sourceName}
                  </span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                    {job.category}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {externalJob && (
                    <button
                      type="button"
                      onClick={handleToggleSave}
                      className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-secondary transition-colors"
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="size-3.5 text-electric fill-electric" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="size-3.5 text-muted-foreground" />
                          Save Job
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1 rounded-md border border-input p-1.5 text-xs hover:bg-secondary"
                    title="Share link"
                  >
                    <Share2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <h1 className="mt-4 text-[clamp(1.7rem,3.2vw,2.4rem)] font-extrabold leading-tight">
                {job.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground border-b border-border pb-6">
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Wallet className="size-4 text-electric" />
                  {job.compensation || 'Pay not listed'}
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="size-4 text-muted-foreground" />
                  {job.location} ({job.isRemote ? 'Remote' : 'Onsite'})
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="size-4 text-muted-foreground" />
                  Checked {new Date(job.lastVerifiedAt).toLocaleDateString()}
                </span>
              </div>

              {/* Verified Source Disclosure */}
              {externalJob && (
                <div className="mt-6 rounded-xl border border-electric/30 bg-electric/5 p-4 text-xs leading-relaxed text-muted-foreground">
                  <p className="flex items-center gap-1.5 font-bold text-foreground mb-1">
                    <ShieldCheck className="size-4 text-electric" />
                    From {job.sourceName}&apos;s career page
                  </p>
                  This listing is copied from <strong>{job.sourceName}</strong>. Apply on their site. AI WorkHub does not submit the application and does not charge a fee.
                </div>
              )}

              {/* Role Overview */}
              <div className="mt-8 space-y-4">
                <h2 className="text-base font-bold text-foreground">Role Overview & Scope</h2>
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {job.description || job.blurb}
                </p>
              </div>

              {/* Required Languages */}
              <div className="mt-8 space-y-3">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Languages className="size-4 text-electric" />
                  Language Requirements
                </h2>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(job.languages)).map((lang, idx) => (
                    <span
                      key={`${lang}-${idx}`}
                      className="rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-xs font-semibold text-foreground"
                    >
                      {lang} (Fluent / Native)
                    </span>
                  ))}
                </div>
              </div>

              {/* Skills & Evaluation Rubric */}
              <div className="mt-8 space-y-3">
                <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Sparkles className="size-4 text-electric" />
                  Key Skills & Rubric Criteria
                </h2>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(job.skills)).map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="rounded-md bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    Skills below are copied from the listing when the employer published them.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    AI WorkHub does not add an agreement threshold.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                    Hours and pay are whatever that listing says.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Sidebar CTA & Provider Verification */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-raised space-y-4 lg:sticky lg:top-24">
              <p className="text-sm font-bold text-foreground">Application Desk</p>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Work Arrangement</span>
                  <span className="font-semibold text-foreground">100% Remote</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Eligibility</span>
                  <span className="font-semibold text-foreground">{job.countryEligibility.join(', ')}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">Payout Model</span>
                  <span className="font-semibold text-foreground">{job.compensation || 'Not listed'}</span>
                </div>
              </div>

              {externalJob ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={applied}
                    onClick={() => setShowApplyModal(true)}
                    className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-md bg-electric px-4 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-md transition-all disabled:opacity-50"
                  >
                    {applied ? (
                      <>
                        <CheckCircle2 className="size-4" />
                        Application &amp; Resume Submitted
                      </>
                    ) : (
                      <>
                        <FileText className="size-4" />
                        Apply with Resume (Talent Pool)
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyExternal}
                    className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-xs font-bold text-foreground hover:bg-secondary shadow-sm transition-all"
                  >
                    Apply on {job.sourceName.split(' ')[0]} Official Portal
                    <ExternalLink className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className="w-full inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border px-4 text-xs font-semibold hover:bg-secondary transition-all"
                  >
                    {isSaved ? <BookmarkCheck className="size-3.5 text-electric" /> : <Bookmark className="size-3.5" />}
                    {isSaved ? 'Saved to Your Dashboard' : 'Save / Bookmark Opportunity'}
                  </button>
                </div>
              ) : isSample ? (
                <p className="rounded-md border border-border bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
                  This is an example of how a project is described. It is not an open requisition, so applications are closed.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={applied}
                  onClick={() => setShowApplyModal(true)}
                  className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-md bg-electric px-4 text-sm font-bold text-electric-foreground hover:bg-electric/90 shadow-md transition-all disabled:opacity-50"
                >
                  {applied ? (
                    <>
                      <CheckCircle2 className="size-4" />
                      Application &amp; Resume Submitted
                    </>
                  ) : (
                    'Apply with Resume & Qualifications'
                  )}
                </button>
              )}

              <p className="text-[0.6875rem] text-center text-muted-foreground">
                Apply on the employer’s site for career-page roles. A role posted here stays on your application record.
              </p>
            </div>
          </div>
        </div>
      </div>

      {showApplyModal && (
        <ApplyJobModal
          jobId={job.id}
          jobTitle={job.title}
          jobBudget={job.compensation || 'Not listed'}
          sourceName={job.sourceName}
          defaultLanguage={job.languages?.[0] || 'Hindi'}
          onClose={() => setShowApplyModal(false)}
          onSuccess={() => {
            setShowApplyModal(false)
            setApplied(true)
          }}
        />
      )}
    </main>
  )
}
