import { Link } from 'react-router'
import { ArrowRight, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/* The field a neon network is drawn behind in the hero: measured from the
   line's vertices and kept here so the SVG never guesses its own height. */
function HeroLine({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 96"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      preserveAspectRatio="none"
    >
      <path
        d="M0 78 46 54 96 66 150 22 206 38 244 12 280 26"
        stroke="var(--electric)"
        strokeOpacity="0.32"
        strokeWidth="1.5"
      />
      <path
        d="M0 92 60 72 118 84 168 52 220 64 280 44"
        stroke="var(--wash-violet)"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      {[
        [46, 54],
        [150, 22],
        [244, 12],
        [118, 84],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.4" fill="var(--electric)" />
      ))}
    </svg>
  )
}

/* The four stages of one project, as a built interface: a node per stage, the
   rules between them filling, and a panel that shows the task being checked.
   Shown in the workflow section and again, smaller, on the home page. */
const flow = [
  { title: 'Register', body: 'A trainer or company account' },
  { title: 'Apply', body: 'Your account, the role, your note' },
  { title: 'Review', body: 'The company sets the status' },
  { title: 'Record', body: 'Accepted work is on the ledger' },
]

export function WorkflowDiagram({ className }: { className?: string }) {
  return (
    <div className={cn('grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch', className)}>
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-base font-bold">A posted role</p>
          <span className="font-label rounded-full bg-secondary px-2.5 py-1 text-[0.6875rem] text-secondary-foreground">
            Illustration
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Sample counts. Not a live project.</p>

        <div className="mt-5 space-y-3">
          {[
            { label: 'Applications', value: 4, of: 4 },
            { label: 'Shortlisted', value: 1, of: 4 },
            { label: 'Accepted', value: 0, of: 4 },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between text-[0.75rem]">
                <span className="text-foreground">{row.label}</span>
                <span className="font-label text-muted-foreground">
                  {row.value} / {row.of}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-electric motion-safe:origin-left motion-safe:animate-[draw-rule_var(--motion-slow)_var(--ease-out)_backwards]"
                  style={{ width: `${(row.value / row.of) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-md border border-border bg-background p-3">
          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-electric text-electric-foreground">
            <Check className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.8125rem] font-semibold">Status is set by the company</p>
            <p className="text-xs text-muted-foreground">
              There is no reviewer note and no agreement score behind these counts.
            </p>
          </div>
        </div>
      </div>

      <ol className="relative flex flex-col gap-0 rounded-lg border border-border bg-card p-2">
        {flow.map((stage, i) => (
          <li key={stage.title} className="relative flex gap-3.5 p-3">
            <div className="flex flex-col items-center">
              <span className="font-label grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-[0.6875rem] font-bold text-background tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              {i < flow.length - 1 && (
                <span aria-hidden="true" className="mt-1 w-px flex-1 bg-border" />
              )}
            </div>
            <div className="pb-2">
              <p className="font-display text-[0.9375rem] font-bold">{stage.title}</p>
              <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">{stage.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* The hero. The attached illustration is the centrepiece, so it is a real
   picture on the page; the neon field, the lines and the floating cards around
   it are components, not pixels baked into the artwork. Each card is an
   illustration of the interface, labelled as one where it is large enough to
   read. */
export function HeroShowcase({ className }: { className?: string }) {
  return (
    <figure className={cn('relative isolate', className)}>
      {/* The glow: blue into violet, tokens only. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background:
            'radial-gradient(88% 74% at 52% 44%, color-mix(in oklch, var(--electric) 24%, transparent) 0%, color-mix(in oklch, var(--violet) 20%, transparent) 46%, transparent 78%)',
        }}
      />

      {/* The lines behind the subject, and three slow dots on an orbit. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <HeroLine className="absolute inset-x-0 top-[12%] h-auto w-full opacity-80" />
        <HeroLine className="absolute inset-x-0 bottom-[8%] h-auto w-full scale-x-[-1] opacity-60" />
        <div className="absolute inset-[6%]">
          <span className="absolute top-1/4 left-[8%] size-1.5 rounded-full bg-electric/80 motion-safe:animate-[drift_7s_ease-in-out_infinite]" />
          <span className="absolute top-[62%] right-[10%] size-2 rounded-full bg-violet/70 motion-safe:animate-[drift_9s_ease-in-out_infinite_1s]" />
          <span className="absolute top-[18%] right-[22%] size-1 rounded-full bg-electric/60 motion-safe:animate-[drift_8s_ease-in-out_infinite_2s]" />
        </div>
      </div>

      <img
        src="/images/ai-trainer.webp"
        alt="A young AI trainer in a blue hoodie holding a laptop, surrounded by a new gig card, an application-sent notice and a prompt-engineering tag."
        width={1408}
        height={1056}
        className="mx-auto h-auto w-full max-w-[38rem] mix-blend-multiply dark:mix-blend-normal"
      />

      {/* The floating cards, at their places from sm up. Below sm they stack
          under the picture rather than overlap it. */}
      <div className="relative mt-4 grid gap-2.5 sm:pointer-events-none sm:absolute sm:inset-0 sm:mt-0">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-card p-3 shadow-raised ring-1 ring-border motion-safe:animate-[float-in_var(--motion-slow)_var(--ease-out)_240ms_backwards] sm:absolute sm:top-[20%] sm:left-0 sm:w-[11.5rem] sm:flex-col sm:items-start sm:gap-2 sm:p-3.5 lg:-left-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-electric text-electric-foreground">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
              <rect x="2" y="3.5" width="12" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.75" />
              <path d="M6 3.5V2.5h4v1" stroke="currentColor" strokeWidth="1.75" />
            </svg>
          </span>
          <div>
            <p className="text-[0.8125rem] leading-tight font-bold">New gig opportunity</p>
            <p className="mt-1 text-[0.6875rem] leading-tight text-muted-foreground">Annotation · Hindi</p>
          </div>
          <span className="ml-auto rounded-full bg-electric px-2.5 py-1 text-[0.625rem] font-semibold text-electric-foreground sm:ml-0">
            View details
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5 rounded-lg bg-foreground p-3 text-background shadow-raised motion-safe:animate-[float-in_var(--motion-slow)_var(--ease-out)_380ms_backwards] sm:absolute sm:top-[8%] sm:right-0 sm:w-[12rem]">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-electric">
            <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.75rem] leading-tight font-semibold">Application sent</p>
            <p className="text-[0.6875rem] leading-tight text-background/70">Awaiting reviewer</p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-electric px-3.5 py-2 text-[0.75rem] font-semibold text-electric-foreground shadow-raised motion-safe:animate-[float-in_var(--motion-slow)_var(--ease-out)_520ms_backwards] sm:absolute sm:right-2 sm:bottom-[24%] sm:w-fit">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden="true">
            <path d="M8 1.5l1.7 4.3 4.3 1.7-4.3 1.7L8 13.5 6.3 9.2 2 7.5l4.3-1.7L8 1.5Z" fill="currentColor" />
          </svg>
          AI Prompt Engineer
        </div>

        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-card p-3 shadow-raised ring-1 ring-border motion-safe:animate-[float-in_var(--motion-slow)_var(--ease-out)_640ms_backwards] sm:absolute sm:bottom-[2%] sm:left-2 sm:w-[10.5rem]">
          <div className="min-w-0 flex-1">
            <p className="text-[0.75rem] leading-tight font-bold">Profile quality</p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full w-[86%] rounded-full bg-electric" />
            </div>
          </div>
          <span className="font-label text-[0.75rem] font-bold tabular-nums">86</span>
        </div>
      </div>
    </figure>
  )
}

/* A short line that names the two sides of the marketplace and sends each to
   its own route. Used under the hero and again in the closing band. */
export function EntryButtons({
  onDark = false,
  className,
}: {
  onDark?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center', className)}>
      <Link
        to="/hire-trainers"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-electric px-6 text-[0.9375rem] font-semibold text-electric-foreground transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] hover:-translate-y-px hover:bg-electric/90 active:translate-y-0 active:scale-[0.985] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
      >
        Hire AI training talent
        <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden="true" />
      </Link>
      <Link
        to="/become-trainer"
        className={cn(
          'inline-flex h-12 items-center justify-center gap-2 rounded-md border px-6 text-[0.9375rem] font-semibold transition-colors',
          onDark
            ? 'border-primary-foreground/35 text-primary-foreground hover:bg-primary-foreground/10'
            : 'border-input bg-background text-foreground hover:bg-secondary'
        )}
      >
        Become an AI trainer
      </Link>
    </div>
  )
}
