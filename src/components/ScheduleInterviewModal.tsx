import { useState, type FormEvent } from 'react'
import {
  X,
  Calendar,
  Clock,
  Video,
  Copy,
  ExternalLink,
  CheckCircle2,
  CalendarPlus,
  Loader2,
  Download,
} from 'lucide-react'
import {
  scheduleInterview,
  isValidMeetingUrl,
  generateGoogleCalendarUrl,
  downloadIcsFile,
  type ScheduledInterview,
  type JobApplication,
} from '@/lib/db'
import { sendInterviewEmailNotification } from '@/lib/emailService'
import { notifySlackInterviewScheduled, getRecruiterSlackConfig } from '@/lib/slackService'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ScheduleInterviewModalProps {
  application: JobApplication
  interviewerName?: string
  interviewerEmail?: string
  onClose: () => void
  onSuccess: (interview: ScheduledInterview) => void
}

export function ScheduleInterviewModal({
  application,
  interviewerName = 'Recruiter / Hiring Lead',
  interviewerEmail = 'recruiter@aiworkhub.in',
  onClose,
  onSuccess,
}: ScheduleInterviewModalProps) {
  // Tomorrow at 14:00 default
  const defaultDate = new Date(Date.now() + 86400000)
  defaultDate.setHours(14, 0, 0, 0)
  const defaultDateStr = defaultDate.toISOString().slice(0, 16)

  const [scheduledAt, setScheduledAt] = useState(defaultDateStr)
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [platform, setPlatform] = useState<'Google Meet' | 'Zoom'>('Google Meet')
  const [meetingUrl, setMeetingUrl] = useState('')
  const [agenda, setAgenda] = useState(
    `Rubric screening & domain calibration for "${application.projectTitle}". Verify language fluency and guidelines adherence.`
  )
  const [submitting, setSubmitting] = useState(false)
  const [createdInterview, setCreatedInterview] = useState<ScheduledInterview | null>(null)

  function handlePlatformChange(newPlatform: 'Google Meet' | 'Zoom') {
    setPlatform(newPlatform)
  }

  function handleCopyMeetingUrl() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(meetingUrl)
      toast.success('Meeting URL copied to clipboard!')
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isValidMeetingUrl(meetingUrl)) {
      toast.error('Paste the https link created in Google Meet or Zoom.')
      return
    }

    setSubmitting(true)
    try {
      const interview = await scheduleInterview({
        applicationId: application.id || `app_${Date.now()}`,
        projectId: application.projectId,
        projectTitle: application.projectTitle,
        candidateUid: application.workerUid,
        candidateName: application.workerName,
        candidateEmail: application.workerEmail,
        candidatePhone: application.workerPhone,
        interviewerName,
        interviewerEmail,
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes,
        platform,
        meetingUrl,
        agenda,
        status: 'Scheduled',
      })

      // 1. Dispatch Automated Email Notification to Candidate & Recruiter
      sendInterviewEmailNotification({
        candidateName: application.workerName,
        candidateEmail: application.workerEmail,
        interviewerName,
        interviewerEmail,
        projectTitle: application.projectTitle,
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes,
        platform,
        meetingUrl,
        agenda,
      }).catch(console.warn)

      // 2. Dispatch Slack Notification to Recruiter workspace channel
      const slackConfig = getRecruiterSlackConfig('recruiter-default')
      if (slackConfig.enabled && slackConfig.notifyOnInterview) {
        notifySlackInterviewScheduled(slackConfig.webhookUrl, {
          candidateName: application.workerName,
          candidateEmail: application.workerEmail,
          projectTitle: application.projectTitle,
          scheduledAt: new Date(scheduledAt).toISOString(),
          platform,
          meetingUrl,
        }).catch(console.warn)
      }

      setCreatedInterview(interview)
      toast.success(`Interview scheduled! Automated calendar invites & email notifications dispatched.`)
      onSuccess(interview)
    } catch (err) {
      console.error(err)
      toast.error('Failed to schedule interview.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="size-5" />
        </button>

        {!createdInterview ? (
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-electric">
              <Calendar className="size-4" />
              <span>Schedule Candidate Interview</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-foreground">
              {application.workerName}
            </h3>
            <p className="text-xs text-muted-foreground">
              Role: <strong className="text-foreground">{application.projectTitle}</strong> ({application.workerEmail})
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-muted-foreground" />
                    Interview Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-muted-foreground" />
                    Duration
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                  >
                    <option value={15}>15 minutes (Quick screen)</option>
                    <option value={30}>30 minutes (Standard evaluation)</option>
                    <option value={45}>45 minutes (Rubric test)</option>
                    <option value={60}>60 minutes (Deep-dive review)</option>
                  </select>
                </div>
              </div>

              {/* Platform Selector */}
              <div>
                <label className="font-semibold text-foreground mb-1 block">
                  Meeting Platform (Free Integration)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handlePlatformChange('Google Meet')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-semibold transition-all',
                      platform === 'Google Meet'
                        ? 'border-electric bg-electric/10 text-foreground shadow-sm'
                        : 'border-border bg-background hover:bg-secondary text-muted-foreground'
                    )}
                  >
                    <span className="flex size-4 items-center justify-center rounded-full bg-emerald-500 text-white font-bold text-[0.625rem]">
                      G
                    </span>
                    Google Meet (Free)
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlatformChange('Zoom')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-semibold transition-all',
                      platform === 'Zoom'
                        ? 'border-electric bg-electric/10 text-foreground shadow-sm'
                        : 'border-border bg-background hover:bg-secondary text-muted-foreground'
                    )}
                  >
                    <Video className="size-3.5 text-blue-500" />
                    Zoom Meeting (Free)
                  </button>
                </div>
              </div>

              {/* Meeting Room Link */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-foreground">
                    {platform} Room URL
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyMeetingUrl}
                    className="text-[0.6875rem] font-semibold text-electric hover:underline flex items-center gap-1"
                  >
                    <Copy className="size-3" />
                    Copy Link
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-xs font-mono"
                />
              </div>

              {/* Agenda / Rubric Focus */}
              <div>
                <label className="font-semibold text-foreground">
                  Interview Agenda & Rubric Topics
                </label>
                <textarea
                  rows={3}
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  placeholder="Describe the interview format and what the candidate will be asked..."
                  className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-input px-3.5 py-2 text-xs font-semibold hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-md bg-electric px-4 py-2 text-xs font-semibold text-electric-foreground hover:bg-electric/90 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Scheduling…
                    </>
                  ) : (
                    'Confirm & Schedule Interview'
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Confirmation Screen */
          <div className="py-2 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-3">
              <CheckCircle2 className="size-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">
              Interview Successfully Scheduled!
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Invitation sent to <strong>{createdInterview.candidateName}</strong> ({createdInterview.candidateEmail}).
            </p>

            <div className="mt-4 rounded-xl border border-border bg-secondary/50 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Scheduled Date:</span>
                <span className="font-bold text-foreground">
                  {new Date(createdInterview.scheduledAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform:</span>
                <span className="font-bold text-foreground">{createdInterview.platform}</span>
              </div>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="text-muted-foreground">Meeting Link:</span>
                <a
                  href={createdInterview.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-bold text-electric hover:underline flex items-center gap-1"
                >
                  Join Room
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href={generateGoogleCalendarUrl(createdInterview)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
              >
                <CalendarPlus className="size-3.5" />
                Add to Google Calendar
              </a>
              <button
                type="button"
                onClick={() => downloadIcsFile(createdInterview)}
                className="inline-flex items-center gap-1.5 rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary text-foreground"
              >
                <Download className="size-3.5 text-muted-foreground" />
                Download .ics Invite
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-input px-4 py-2 text-xs font-semibold hover:bg-secondary"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
