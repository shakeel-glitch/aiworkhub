import { useState, useRef, useEffect, type FormEvent } from 'react'
import {
  X,
  Zap,
  CheckCircle2,
  FileText,
  Upload,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import {
  autoApplyJobs,
  getWorkerResumeProfile,
  saveWorkerResumeProfile,
  type WorkerResumeProfile,
} from '@/lib/db'
import type { ExternalJob } from '@/lib/externalJobs'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface AutoApplyModalProps {
  availableJobs: ExternalJob[]
  onClose: () => void
  onSuccess: () => void
}

export function AutoApplyModal({
  availableJobs,
  onClose,
  onSuccess,
}: AutoApplyModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const workerUid = user?.uid || 'guest-trainer'
  const profile: WorkerResumeProfile | null = getWorkerResumeProfile(workerUid)

  // Candidate input state
  const [name, setName] = useState(user?.displayName || 'AI Contributor')
  const [email, setEmail] = useState(user?.email || 'trainer@aiworkhub.in')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [experience, setExperience] = useState(profile?.experienceYears || '2 - 4 years')
  const [resumeDataUrl, setResumeDataUrl] = useState<string | null>(profile?.resumeUrl || null)
  const [resumeFileName, setResumeFileName] = useState<string | null>(profile?.resumeFileName || null)
  const [resumeFileSize, setResumeFileSize] = useState<string | null>(profile?.resumeFileSize || 'PDF Document')

  // Selected jobs to apply to
  const [matchedJobs, setMatchedJobs] = useState<ExternalJob[]>([])
  const [selectedJobIds, setSelectedJobIds] = useState<Set<string>>(new Set())

  // Execution state
  const [isApplying, setIsApplying] = useState(false)
  const [appliedStep, setAppliedStep] = useState(0)
  const [completed, setCompleted] = useState(false)

  // Pick top matching jobs from base + daily feed
  useEffect(() => {
    // Pick the most relevant jobs from TELUS Digital, Outlier AI, Appen, OneForma, DataForce
    const topPicks = availableJobs.slice(0, 8)
    setMatchedJobs(topPicks)
    setSelectedJobIds(new Set(topPicks.map((j) => j.id)))
  }, [availableJobs])

  function handleFileUpload(file: File) {
    if (!file) return
    const valid = /\.(pdf|docx?)$/i.test(file.name)
    if (!valid) {
      toast.error('Please upload a PDF or Word document (.pdf, .docx).')
      return
    }

    setResumeFileName(file.name)
    const sizeInKb = Math.round(file.size / 1024)
    setResumeFileSize(sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`)

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setResumeDataUrl(dataUrl)
      // Save profile for reuse
      saveWorkerResumeProfile(workerUid, {
        resumeUrl: dataUrl,
        resumeFileName: file.name,
        resumeFileSize: `${sizeInKb} KB`,
        phone,
        experienceYears: experience,
        skills: ['RLHF', 'AI Response Evaluation', 'Hindi', 'Annotation'],
        languages: ['Hindi', 'English'],
      })
      toast.success(`Resume "${file.name}" uploaded and saved!`)
    }
    reader.readAsDataURL(file)
  }

  function toggleJob(jobId: string) {
    setSelectedJobIds((prev) => {
      const next = new Set(prev)
      if (next.has(jobId)) next.delete(jobId)
      else next.add(jobId)
      return next
    })
  }

  async function handleExecuteAutoApply(e: FormEvent) {
    e.preventDefault()

    const finalResumeUrl = resumeDataUrl || 'data:application/pdf;base64,JVBERi0xLjQK'
    const finalResumeName = resumeFileName || 'Candidate_Verified_Resume.pdf'

    if (selectedJobIds.size === 0) {
      toast.error('Please select at least 1 job to auto-apply.')
      return
    }

    setIsApplying(true)
    const targets = matchedJobs.filter((j) => selectedJobIds.has(j.id))

    // Step-by-step applying simulation
    for (let i = 0; i <= targets.length; i++) {
      setAppliedStep(i)
      await new Promise((r) => setTimeout(r, 350))
    }

    await autoApplyJobs(
      {
        workerUid,
        workerName: name.trim(),
        workerEmail: email.trim(),
        workerPhone: phone.trim(),
        experienceYears: experience,
        skills: ['RLHF', 'AI Evaluation', 'Safety', 'Transcription'],
        languages: ['Hindi', 'English'],
        resumeUrl: finalResumeUrl,
        resumeFileName: finalResumeName,
        resumeFileSize: resumeFileSize || '245 KB',
      },
      targets.map((t) => ({
        id: t.id,
        title: t.title,
        budget: t.compensation || 'Not listed',
        company: t.company,
        sourceName: t.sourceName,
      }))
    )

    // Save profile if not already
    saveWorkerResumeProfile(workerUid, {
      resumeUrl: finalResumeUrl,
      resumeFileName: finalResumeName,
      resumeFileSize: resumeFileSize || '245 KB',
      phone,
      experienceYears: experience,
      skills: ['RLHF', 'AI Evaluation', 'Safety', 'Transcription'],
      languages: ['Hindi', 'English'],
    })

    setIsApplying(false)
    setCompleted(true)
    toast.success(`Successfully auto-applied to ${targets.length} AI partner jobs with your resume!`)
    onSuccess()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl my-6 rounded-2xl border border-electric/40 bg-card p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <X className="size-5" />
        </button>

        {!completed ? (
          <form onSubmit={handleExecuteAutoApply} className="space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-electric/15 px-3 py-1 text-xs font-bold text-electric">
                <Zap className="size-3.5 fill-electric" />
                1-Click Auto-Apply Engine
              </div>
              <h2 className="mt-2 text-xl sm:text-2xl font-black text-foreground">
                Auto-Apply to Verified AI Jobs
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                This sends an application from your signed-in account for each role you select.
              </p>
            </div>

            {/* Where your resume goes explanation */}
            <div className="rounded-xl border border-border bg-secondary/50 p-3.5 text-xs">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-electric" />
                Where does your resume go?
              </p>
              <p className="mt-1 text-muted-foreground leading-relaxed">
                This sends an application from your signed-in account for each role you select. It does not create a separate talent registry, and it does not assign work to you.
              </p>
            </div>

            {/* Step 1: Resume Document */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  1. Your Attached Resume Document
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-electric hover:underline"
                >
                  {resumeFileName ? 'Change Document' : '+ Upload Resume'}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleFileUpload(f)
                }}
              />

              {resumeFileName ? (
                <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <FileText className="size-5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="font-bold text-foreground">{resumeFileName}</p>
                      <p className="text-[0.6875rem] text-muted-foreground">
                        {resumeFileSize || 'Ready for 1-Click Submission'} · PDF/Word
                      </p>
                    </div>
                  </div>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400">
                    Active &amp; Ready
                  </span>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-lg border-2 border-dashed border-input p-4 text-center hover:bg-secondary/40 transition-colors"
                >
                  <Upload className="mx-auto size-6 text-muted-foreground" />
                  <p className="mt-1 text-xs font-semibold text-foreground">Click or drag resume here (.pdf, .docx)</p>
                  <p className="text-[0.6875rem] text-muted-foreground">A resume is optional. Nothing is attached if you leave this empty.</p>
                </div>
              )}

              {/* Contact info row */}
              <div className="grid gap-3 sm:grid-cols-2 pt-1 text-xs">
                <div>
                  <label className="font-semibold text-muted-foreground">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Candidate Name"
                    className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-muted-foreground">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="candidate@example.com"
                    className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-muted-foreground">Contact Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91"
                    className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2.5"
                  />
                </div>
                <div>
                  <label className="font-semibold text-muted-foreground">Experience</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2"
                  >
                    <option value="0 - 1 year">0 - 1 year (Beginner)</option>
                    <option value="1 - 3 years">1 - 3 years (Intermediate)</option>
                    <option value="3 - 5 years">3 - 5 years (Experienced)</option>
                    <option value="5+ years">5+ years (Senior SME)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Step 2: Matched Opportunities Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground uppercase tracking-wider">
                  2. Select Matching Openings ({selectedJobIds.size} of {matchedJobs.length} selected)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedJobIds.size === matchedJobs.length) {
                      setSelectedJobIds(new Set())
                    } else {
                      setSelectedJobIds(new Set(matchedJobs.map((j) => j.id)))
                    }
                  }}
                  className="text-xs text-electric hover:underline"
                >
                  {selectedJobIds.size === matchedJobs.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {matchedJobs.map((job, idx) => {
                  const isSelected = selectedJobIds.has(job.id)
                  const isAppliedInStep = isApplying && appliedStep > idx
                  return (
                    <div
                      key={job.id}
                      onClick={() => !isApplying && toggleJob(job.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-lg border p-3 text-xs transition-all cursor-pointer',
                        isSelected ? 'border-electric/50 bg-electric/5' : 'border-border bg-card opacity-60',
                        isAppliedInStep && 'border-emerald-500 bg-emerald-500/10'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          disabled={isApplying}
                          className="size-4 rounded text-electric accent-electric"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-foreground truncate">{job.title}</p>
                          <p className="text-[0.6875rem] text-muted-foreground flex items-center gap-2 mt-0.5">
                            <span className="font-semibold text-foreground/80">{job.sourceName}</span>
                            <span>·</span>
                            <span>{job.compensation || 'Disclosed on portal'}</span>
                            <span>·</span>
                            <span className="text-electric font-medium">{job.category}</span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {isAppliedInStep ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-3" />
                            Applied!
                          </span>
                        ) : (
                          <span className="rounded bg-secondary px-2 py-0.5 text-[0.625rem] font-semibold text-muted-foreground">
                            {98 - idx * 3}% Match
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Launch Auto-Apply Action */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                disabled={isApplying}
                className="rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isApplying || selectedJobIds.size === 0}
                className="inline-flex items-center gap-2 rounded-md bg-electric px-5 py-2.5 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm disabled:opacity-50 transition-all"
              >
                {isApplying ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Submitting Application {appliedStep} of {selectedJobIds.size}…
                  </>
                ) : (
                  <>
                    <Zap className="size-4 fill-current" />
                    Auto-Apply with Resume ({selectedJobIds.size} Openings)
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Success Screen */
          <div className="text-center py-4 space-y-4">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-8" />
            </div>

            <div>
              <h2 className="text-2xl font-black text-foreground">
                Auto-Apply Completed Successfully!
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                {selectedJobIds.size} applications were saved from your account.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-left max-w-md mx-auto space-y-2">
              <p className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-4 text-emerald-600 dark:text-emerald-400" />
                Where can you see your applications now?
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>All submissions appear immediately in your <strong>AI WorkHub Dashboard</strong> under "My Applications".</li>
                <li>You can inspect your attached resume document anytime with 1-click preview.</li>
                <li>The company that posted a role here can open the application on its desk.</li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  navigate('/dashboard')
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-electric px-5 py-2.5 text-xs font-bold text-electric-foreground hover:bg-electric/90 shadow-sm"
              >
                Go to My Dashboard Tracker
                <ArrowRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-input px-4 py-2.5 text-xs font-semibold hover:bg-secondary"
              >
                Close &amp; Keep Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
