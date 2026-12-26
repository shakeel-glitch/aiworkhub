import { useState, useRef, type FormEvent } from 'react'
import {
  X,
  Upload,
  FileText,
  CheckCircle2,
  Award,
  Loader2,
  Trash2,
  Phone,
  Mail,
  User,
  Briefcase,
  Languages,
} from 'lucide-react'
import { submitApplication, getWorkerResumeProfile } from '@/lib/db'
import { getWorkerCertificates, type WorkerCertificate } from '@/lib/certificates'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ApplyJobModalProps {
  jobId: string
  jobTitle: string
  jobBudget: string
  sourceName?: string
  defaultLanguage?: string
  onClose: () => void
  onSuccess: () => void
}

export function ApplyJobModal({
  jobId,
  jobTitle,
  jobBudget,
  sourceName,
  defaultLanguage = 'Hindi',
  onClose,
  onSuccess,
}: ApplyJobModalProps) {
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const workerUid = user?.uid || 'guest-trainer'
  const activeProfile = getWorkerResumeProfile(workerUid)

  const [name, setName] = useState(user?.displayName || 'AI Contributor')
  const [email, setEmail] = useState(user?.email || 'trainer@aiworkhub.in')
  const [phone, setPhone] = useState(activeProfile?.phone || '')
  const [experienceYears, setExperienceYears] = useState(activeProfile?.experienceYears || '2 - 4 years')
  const [primaryLang, setPrimaryLang] = useState(defaultLanguage)
  const [skills, setSkills] = useState(activeProfile?.skills?.join(', ') || 'RLHF, AI Response Evaluation, Indic Data')
  const [coverNote, setCoverNote] = useState('')

  // Resume file state - initialized with worker's active profile
  const [resumeFileName, setResumeFileName] = useState<string | null>(activeProfile?.resumeFileName || 'Candidate_Verified_Resume.pdf')
  const [resumeFileSize, setResumeFileSize] = useState<string | null>(activeProfile?.resumeFileSize || 'PDF Document')
  const [resumeDataUrl, setResumeDataUrl] = useState<string | null>(activeProfile?.resumeUrl || null)
  const [isDragging, setIsDragging] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [certificates] = useState<WorkerCertificate[]>(() =>
    user ? getWorkerCertificates(user.uid) : []
  )

  function handleFileSelected(file: File) {
    if (!file) return

    // Validate file type
    const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
    if (!validTypes.includes(file.type) && !/\.(pdf|docx?|txt)$/i.test(file.name)) {
      toast.error('Please upload a PDF or Word document (.pdf, .docx).')
      return
    }

    // Validate size (max 8MB)
    if (file.size > 8 * 1024 * 1024) {
      toast.error('File size exceeds 8MB limit. Please upload a smaller document.')
      return
    }

    setResumeFileName(file.name)
    const sizeInKb = Math.round(file.size / 1024)
    setResumeFileSize(sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`)

    const reader = new FileReader()
    reader.onload = () => {
      setResumeDataUrl(reader.result as string)
      toast.success(`Resume "${file.name}" attached!`)
    }
    reader.readAsDataURL(file)
  }

  function handleRemoveResume() {
    setResumeFileName(null)
    setResumeFileSize(null)
    setResumeDataUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) {
      toast.error('Sign in before you apply.')
      return
    }
    if (!name.trim() || !email.trim()) {
      toast.error('Name and email are required.')
      return
    }

    if (!resumeFileName && !resumeDataUrl) {
      toast.error('Please attach your CV / Resume to submit your application.')
      return
    }

    setSubmitting(true)
    try {
      const skillsArray = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const certCodes = certificates.map((c) => `${c.courseTitle} (${c.verificationCode})`)

      await submitApplication({
        projectId: jobId,
        projectTitle: jobTitle,
        projectBudget: jobBudget,
        workerUid: user?.uid || '',
        workerName: name.trim(),
        workerEmail: email.trim(),
        workerPhone: phone.trim() || undefined,
        experienceYears,
        skills: skillsArray,
        language: primaryLang,
        languages: [primaryLang, 'English'],
        resumeUrl: resumeDataUrl || undefined,
        resumeFileName: resumeFileName || undefined,
        resumeFileSize: resumeFileSize || undefined,
        coverNote: coverNote.trim() || 'Excited to contribute to this AI evaluation and training batch.',
        certificationsAttached: certCodes,
      })

      window.dispatchEvent(new CustomEvent('aiwh:application_submitted'))
      toast.success(`Application for "${jobTitle}" submitted successfully!`)
      onSuccess()
    } catch (err) {
      console.error(err)
      toast.error('Failed to submit application. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-5" />
        </button>

        <div className="border-b border-border pb-4">
          <div className="flex items-center gap-2 text-xs font-bold text-electric">
            <Briefcase className="size-4" />
            <span>AI Trainer Job Application</span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold text-foreground">{jobTitle}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span>Budget / Rate: <strong className="text-foreground">{jobBudget}</strong></span>
            {sourceName && <span>Provider: <strong className="text-foreground">{sourceName}</strong></span>}
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-electric/30 bg-electric/5 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <CheckCircle2 className="size-4 text-electric shrink-0" />
            <span>Direct In-Platform Application with Verified Resume</span>
          </div>
          <p className="mt-1 text-[0.6875rem] text-muted-foreground leading-relaxed">
            This application is stored with your signed-in account and shown on your desk. The company that posted the role can read it.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* Candidate Personal Details */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <User className="size-3.5 text-muted-foreground" />
                Full Legal Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <Phone className="size-3.5 text-muted-foreground" />
                Contact Phone / WhatsApp *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91"
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <Briefcase className="size-3.5 text-muted-foreground" />
                Experience in AI Training / Data Work
              </label>
              <select
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="Entry Level (< 1 year)">Entry Level (&lt; 1 year)</option>
                <option value="1 - 3 years">1 - 3 years</option>
                <option value="3 - 5 years">3 - 5 years</option>
                <option value="5+ years (Senior / Lead)">5+ years (Senior / Lead)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1.5">
                <Languages className="size-3.5 text-muted-foreground" />
                Primary Working Language
              </label>
              <select
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                {['Hindi', 'English', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Kannada', 'Gujarati'].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-foreground">Skills & Work Types</label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. RLHF, Bounding Box, Transcription"
                className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs"
              />
            </div>
          </div>

          {/* Resume / CV Upload Section */}
          <div>
            <label className="font-semibold text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="size-3.5 text-muted-foreground" />
                Resume / Curriculum Vitae (.pdf, .docx) *
              </span>
              <span className="text-[0.6875rem] font-normal text-muted-foreground">Max 8MB</span>
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileSelected(e.target.files[0])}
            />

            {!resumeFileName ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  if (e.dataTransfer.files?.[0]) handleFileSelected(e.dataTransfer.files[0])
                }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  'mt-1.5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors',
                  isDragging
                    ? 'border-electric bg-electric/10'
                    : 'border-border bg-secondary/30 hover:bg-secondary/60 hover:border-foreground/30'
                )}
              >
                <Upload className="size-7 text-muted-foreground mb-2" />
                <p className="text-xs font-semibold text-foreground">
                  Click to select your Resume or drag & drop file here
                </p>
                <p className="text-[0.6875rem] text-muted-foreground mt-0.5">
                  PDF or Word format. Employers inspect your experience and qualifications.
                </p>
              </div>
            ) : (
              <div className="mt-1.5 flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <FileText className="size-4" />
                  </div>
                  <div>
                    <p className="font-bold text-foreground text-xs">{resumeFileName}</p>
                    <p className="text-[0.6875rem] text-muted-foreground">{resumeFileSize} · Ready to submit</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveResume}
                  title="Remove resume"
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </div>

          {/* Academy Verified Credentials Attached */}
          {certificates.length > 0 && (
            <div className="rounded-xl border border-electric/30 bg-electric/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-electric mb-1">
                <Award className="size-3.5" />
                <span>Verified Academy Credentials Attached ({certificates.length})</span>
              </div>
              <p className="text-[0.6875rem] text-muted-foreground mb-2">
                Your passed rubric certifications are automatically included with this application:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {certificates.map((c) => (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-1 rounded bg-background border border-border px-2 py-0.5 text-[0.625rem] font-semibold text-foreground"
                  >
                    <CheckCircle2 className="size-3 text-emerald-500" />
                    {c.courseTitle} ({c.score}%)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Cover Note */}
          <div>
            <label className="font-semibold text-foreground">
              Cover Note & Availability (Optional)
            </label>
            <textarea
              rows={3}
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Tell the recruiter about your domain background, weekly availability, or relevant past projects..."
              className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-md bg-electric px-5 py-2 text-xs font-semibold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Submitting Application…
                </>
              ) : (
                'Submit Application & Resume'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
