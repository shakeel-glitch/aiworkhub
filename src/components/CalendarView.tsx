import { useState } from 'react'
import {
  Calendar,
  Clock,
  Video,
  ExternalLink,
  CalendarPlus,
  User,
  Building2,
  Download,
} from 'lucide-react'
import {
  generateGoogleCalendarUrl,
  updateInterviewStatus,
  downloadIcsFile,
  type ScheduledInterview,
} from '@/lib/db'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CalendarViewProps {
  interviews: ScheduledInterview[]
  isRecruiter?: boolean
  onStatusChange?: (interviewId: string, status: 'Scheduled' | 'Completed' | 'Cancelled') => void
}

export function CalendarView({
  interviews,
  isRecruiter = false,
  onStatusChange,
}: CalendarViewProps) {
  const [filter, setFilter] = useState<'all' | 'Scheduled' | 'Completed'>('all')

  const filteredInterviews = interviews.filter((i) =>
    filter === 'all' ? true : i.status === filter
  )

  async function handleToggleStatus(interviewId: string, nextStatus: 'Scheduled' | 'Completed' | 'Cancelled') {
    await updateInterviewStatus(interviewId, nextStatus)
    if (onStatusChange) {
      onStatusChange(interviewId, nextStatus)
    }
    toast.success(`Interview marked as ${nextStatus}!`)
  }

  return (
    <div className="space-y-4">
      {/* Calendar Header & Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="size-4 text-electric" />
          <span className="font-bold text-sm text-foreground">
            Interview Schedule &amp; Video Sessions
          </span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.6875rem] font-semibold text-muted-foreground">
            {filteredInterviews.length} sessions
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={cn(
              'rounded-md px-2.5 py-1 font-semibold transition-colors',
              filter === 'all' ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'
            )}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('Scheduled')}
            className={cn(
              'rounded-md px-2.5 py-1 font-semibold transition-colors',
              filter === 'Scheduled' ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'
            )}
          >
            Upcoming
          </button>
          <button
            type="button"
            onClick={() => setFilter('Completed')}
            className={cn(
              'rounded-md px-2.5 py-1 font-semibold transition-colors',
              filter === 'Completed' ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground hover:text-foreground'
            )}
          >
            Completed
          </button>
        </div>
      </div>

      {filteredInterviews.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredInterviews.map((item) => {
            const date = new Date(item.scheduledAt)
            const isUpcoming = date > new Date() && item.status === 'Scheduled'

            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-xl border p-4 flex flex-col justify-between transition-all bg-card shadow-sm',
                  isUpcoming ? 'border-electric/40 bg-electric/5' : 'border-border'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[0.6875rem] font-bold',
                        item.platform === 'Google Meet'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                      )}
                    >
                      <Video className="size-3" />
                      {item.platform}
                    </span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 text-[0.625rem] font-bold uppercase',
                        item.status === 'Scheduled' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                        item.status === 'Completed' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                        item.status === 'Cancelled' && 'bg-destructive/15 text-destructive'
                      )}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h4 className="mt-2 text-sm font-bold text-foreground">
                    {item.projectTitle}
                  </h4>

                  <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Clock className="size-3 text-muted-foreground" />
                      <span className="font-semibold text-foreground">
                        {date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
                        {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({item.durationMinutes} min)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <User className="size-3 text-muted-foreground" />
                      <span>
                        Candidate: <strong className="text-foreground">{item.candidateName}</strong> ({item.candidateEmail})
                      </span>
                    </div>

                    {isRecruiter && (
                      <div className="flex items-center gap-1.5">
                        <Building2 className="size-3 text-muted-foreground" />
                        <span>Interviewer: {item.interviewerName}</span>
                      </div>
                    )}
                  </div>

                  {item.agenda && (
                    <div className="mt-2 rounded bg-secondary/50 p-2 text-[0.6875rem] text-muted-foreground line-clamp-2 border border-border/60">
                      <strong>Agenda:</strong> {item.agenda}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <a
                      href={item.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-electric px-3 py-1.5 text-xs font-semibold text-electric-foreground hover:bg-electric/90 shadow-sm"
                    >
                      <Video className="size-3.5" />
                      Join {item.platform.split(' ')[0]}
                      <ExternalLink className="size-3" />
                    </a>

                    <a
                      href={generateGoogleCalendarUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Add to Google Calendar"
                      className="inline-flex items-center gap-1 rounded-md border border-input px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary text-foreground"
                    >
                      <CalendarPlus className="size-3.5 text-muted-foreground" />
                      GCal
                    </a>

                    <button
                      type="button"
                      onClick={() => downloadIcsFile(item)}
                      title="Download iCal (.ics) invite"
                      className="inline-flex items-center gap-1 rounded-md border border-input px-2.5 py-1.5 text-xs font-semibold hover:bg-secondary text-foreground"
                    >
                      <Download className="size-3.5 text-muted-foreground" />
                      .ics
                    </button>
                  </div>

                  {isRecruiter && item.status === 'Scheduled' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item.id, 'Completed')}
                        className="rounded px-2 py-1 text-[0.625rem] font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        ✓ Completed
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item.id, 'Cancelled')}
                        className="rounded px-2 py-1 text-[0.625rem] font-bold text-destructive hover:bg-destructive/10"
                      >
                        ✕ Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          <Calendar className="mx-auto size-7 text-muted-foreground mb-2 opacity-50" />
          <p className="font-semibold text-foreground">No scheduled interviews found</p>
          <p className="mt-0.5">
            When recruiters schedule screening calls or rubric evaluations, they will appear here with instant Google Meet and Calendar links.
          </p>
        </div>
      )}
    </div>
  )
}
