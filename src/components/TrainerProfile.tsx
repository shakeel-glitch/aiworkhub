import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, BadgeCheck, MapPin, Star } from 'lucide-react'

/* A worker's own profile, built as the interface the platform would show: the
   certified work types, the running quality score, and the batches still open.
   Every figure is a placeholder and the panel is labelled an illustration. */

const skills = ['Annotation', 'Evaluation', 'Hindi', 'English']

export function TrainerProfile({ className }: { className?: string }) {
  const [tab, setTab] = useState<'profile' | 'batches'>('profile')

  const bars = useMemo(() => [78, 86, 82, 92, 88, 95, 91], [])

  return (
    <div className={className}>
      <div className="rounded-xl border border-border bg-card p-4 shadow-raised sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[0.9375rem] font-bold">Trainer profile</p>
          <span className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Illustration
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground font-display text-[1.0625rem] font-extrabold text-background"
          >
            AS
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[0.9375rem] font-bold">
              Aarti S.
              <BadgeCheck className="size-4 text-electric" strokeWidth={2.25} aria-hidden="true" />
            </p>
            <p className="flex items-center gap-1 text-[0.75rem] text-muted-foreground">
              <MapPin className="size-3" strokeWidth={2.25} aria-hidden="true" />
              Pune, India · Hindi / English
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-1 rounded-md bg-secondary p-1" role="tablist" aria-label="Profile view">
          {(['profile', 'batches'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-9 flex-1 rounded-sm px-3 text-[0.75rem] font-semibold capitalize transition-colors ${
                tab === t ? 'bg-card text-foreground shadow-raised' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t === 'profile' ? 'Profile' : 'Open batches'}
            </button>
          ))}
        </div>

        {tab === 'profile' ? (
          <div className="mt-4">
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold text-secondary-foreground"
                >
                  {s}
                </span>
              ))}
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-[0.75rem] text-muted-foreground">Quality score</p>
                <p className="flex items-baseline gap-1 font-display text-[1.75rem] leading-none font-extrabold">
                  94
                  <span className="text-[0.75rem] font-semibold text-muted-foreground">/ 100</span>
                </p>
              </div>
              <p className="flex items-center gap-1 text-[0.6875rem] font-semibold text-muted-foreground">
                <Star className="size-3 fill-electric text-electric" aria-hidden="true" />
                Last 12 batches
              </p>
            </div>
            <div className="mt-3 flex h-16 items-end gap-1.5" aria-hidden="true">
              {bars.map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-t bg-electric/75 transition-all duration-[var(--motion-slow)]"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {['Hindi evaluation · 400 prompts', 'Speech QA · 2 hours audio', 'Search relevance · 250 queries'].map((b) => (
              <li
                key={b}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-[0.75rem]"
              >
                <span className="min-w-0 truncate">{b}</span>
                <Link
                  to="/find-jobs"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground underline underline-offset-4"
                >
                  Open
                  <ArrowUpRight className="size-3" strokeWidth={2.25} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-[0.75rem] text-muted-foreground">Practice project approved</p>
          <Link
            to="/academy"
            className="inline-flex min-h-9 items-center gap-1 text-[0.75rem] font-semibold underline underline-offset-4"
          >
            Academy
            <ArrowUpRight className="size-3" strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
