import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BellDot,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Fingerprint,
  GraduationCap,
  Languages,
  Lock,
  Mic,
  ScanEye,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Timer,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { useRevealSequence } from '@/lib/useRevealSequence'
import { cn } from '@/lib/utils'

/* Shared section furniture: the shell every band is built from, the icon sets the
   service and benefit lists are built from, and the form primitives the four
   forms on this site share. One stroke weight throughout: 2. */

export function Section({
  children,
  ground = 'paper',
  labelledBy,
  className,
  id,
}: {
  children: ReactNode
  ground?: 'paper' | 'band' | 'navy'
  labelledBy?: string
  className?: string
  id?: string
}) {
  const tones = {
    paper: '',
    band: 'bg-secondary',
    navy: 'bg-primary text-primary-foreground',
  }
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn(tones[ground], className)}>
      <div className="mx-auto w-full max-w-content px-gutter py-section">{children}</div>
    </section>
  )
}

export function Eyebrow({ children, onDark = false }: { children: ReactNode; onDark?: boolean }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-[0.6875rem] font-bold tracking-[0.14em] uppercase',
        onDark ? 'text-electric-light' : 'text-muted-foreground'
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', onDark ? 'bg-electric-light' : 'bg-electric')} />
      {children}
    </p>
  )
}

/* A section's opening statement: heading and one supporting line, no label. */
export function SectionHeading({
  id,
  children,
  lead,
  className,
}: {
  id?: string
  children: ReactNode
  lead?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('max-w-2xl', className)}>
      <h2 id={id} className="text-[clamp(1.75rem,3.4vw,2.65rem)]">
        {children}
      </h2>
      {lead ? <p className="mt-3 text-[1.0625rem] text-muted-foreground">{lead}</p> : null}
    </div>
  )
}

/* ── The work types: eight, each with its own meaning, not a numbered list. ── */
export const workTypes = [
  { icon: ScanEye, name: 'Image & video annotation', body: 'Boxes, masks, keypoints and relationships across frames and documents.', receive: 'A posted role that names this work. The company reviews the applications.' },
  { icon: FileText, name: 'Text labelling', body: 'Intent, sentiment, entities and triage labels against a written rubric.', receive: 'Classified rows with the edge cases marked and explained.' },
  { icon: Mic, name: 'Transcription', body: 'Verbatim speech with speaker labels and timestamps, in Indic languages and English.', receive: 'Timestamped transcripts, plus a list of unusable audio.' },
  { icon: Sparkles, name: 'Prompt writing', body: 'Task prompts and variations, tested until the model answers reliably.', receive: 'Prompt sets with the failure cases each one was tested against.' },
  { icon: TrendingUp, name: 'Evaluation & ranking', body: 'Ratings and pairwise preference on model answers, with reasons recorded.', receive: 'Ranked pairs with a written reason per comparison.' },
  { icon: Languages, name: 'Localisation & review', body: 'Translation with native review, keeping the product’s tone in the target language.', receive: 'Translated strings with reviewer notes on tone.' },
  { icon: ShieldCheck, name: 'Red teaming', body: 'Adversarial prompts written and scored in the language the product ships in.', receive: 'Reproducible failure cases, severity-ranked.' },
  { icon: GraduationCap, name: 'Model training sets', body: 'Multi-turn dialogues, corrections and reference answers assembled to a spec.', receive: 'A structured set, de-duplicated and schema-checked.' },
]

/* ── The discovery band: six categories with a live search beside them. ────── */
const discovery = [
  { icon: Sparkles, name: 'AI training', detail: 'Prompt writing, ratings, red teaming', match: 'prompting' },
  { icon: Languages, name: 'Language work', detail: 'Translation, transcription, review', match: 'multilingual' },
  { icon: ScanEye, name: 'Data labelling', detail: 'Image, video and document annotation', match: 'annotation' },
  { icon: Mic, name: 'Voice data', detail: 'Collection and a second-pass check', match: 'transcription' },
  { icon: TrendingUp, name: 'Search & ranking', detail: 'Relevance, intent, result review', match: 'evaluation' },
  { icon: ShieldCheck, name: 'Safety review', detail: 'Moderation and policy evaluation', match: 'evaluation' },
]

export function DiscoveryBand() {
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()
  const rows = needle
    ? discovery.filter((d) => `${d.name} ${d.detail} ${d.match}`.toLowerCase().includes(needle))
    : discovery.slice(0, 4)

  return (
    <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-12">
      <div>
        <Eyebrow>Browse by work</Eyebrow>
        <h2 className="mt-3 text-[clamp(1.75rem,3.2vw,2.6rem)]">Find the kind of work you can do</h2>
        <p className="mt-3 max-w-sm text-muted-foreground">
          These are the kinds of work a role can name. Opening one filters the job board. It does not test you.
        </p>
        <Link
          to="/find-jobs"
          className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-md border border-input px-4 text-[0.875rem] font-semibold transition-colors hover:bg-card"
        >
          <Briefcase className="size-4" strokeWidth={2} aria-hidden="true" />
          Browse all projects
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-raised sm:p-5">
        <label htmlFor="discovery-search" className="text-[0.75rem] font-bold">
          Search work types
        </label>
        <div className="relative mt-1.5">
          <input
            id="discovery-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try “voice”, “language” or “safety”"
            className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground/70 hover:border-foreground/35"
          />
        </div>
        <ul className="mt-3 divide-y divide-border" aria-live="polite">
          {rows.length > 0 ? (
            rows.map((d) => (
              <li key={d.name}>
                <Link to="/find-jobs" className="group flex min-h-14 items-center gap-3 py-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-foreground">
                    <d.icon className="size-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-bold">{d.name}</span>
                    <span className="block text-[0.75rem] text-muted-foreground">{d.detail}</span>
                  </span>
                  <ChevronRight
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))
          ) : (
            <li className="py-8 text-center">
              <p className="text-[0.875rem] font-semibold">No work type matches “{q}”</p>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                Try a language name, or{' '}
                <button type="button" onClick={() => setQ('')} className="font-semibold underline underline-offset-4">
                  clear the search
                </button>
                .
              </p>
            </li>
          )}
        </ul>
      </div>
    </div>
  )
}

/* ── The wallet: payment states drawn, not described. ──────────────────────── */
export function WalletPanel() {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-raised">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[0.875rem] font-bold">
          <Wallet className="size-4" strokeWidth={2} aria-hidden="true" />
          This week
        </p>
        <span className="rounded-full border border-border px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          Example
        </span>
      </div>
      <p className="mt-3 font-display text-[1.75rem] leading-none font-extrabold">₹4,820</p>
      <p className="text-[0.75rem] text-muted-foreground">released on 3 approved batches</p>
      <ul className="mt-4 space-y-2">
        {[
          ['Hindi evaluation · batch 07', 'Approved', '₹2,100'],
          ['Speech QA · 2h audio', 'Approved', '₹1,920'],
          ['Search relevance · 300 rows', 'Approved', '₹800'],
          ['Image captions · batch 12', 'In review', '—'],
        ].map(([task, state, amount]) => (
          <li key={task} className="flex items-center justify-between gap-3 border-b border-dashed border-border pb-2 text-[0.75rem] last:border-0 last:pb-0">
            <span className="min-w-0 truncate">{task}</span>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-semibold',
                state === 'Approved' ? 'bg-positive/15 text-foreground' : 'bg-secondary text-muted-foreground'
              )}
            >
              {state === 'Approved' && <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />}
              {state}
            </span>
            <span className="w-14 shrink-0 text-right font-semibold tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── The team view a company's delivery lead works from. ──────────────────── */
export function TeamView({ className }: { className?: string }) {
  const people = [
    { initials: 'AS', name: 'Aarti S.', lang: 'Hindi', done: 86, stage: 'Reviewed' },
    { initials: 'RK', name: 'Ravi K.', lang: 'Tamil', done: 64, stage: 'In review' },
    { initials: 'MP', name: 'Meera P.', lang: 'Marathi', done: 92, stage: 'Reviewed' },
    { initials: 'TB', name: 'Tanvi B.', lang: 'Bengali', done: 38, stage: 'Assigned' },
  ]
  return (
    <div className={cn('overflow-hidden rounded-xl border border-border bg-card shadow-raised', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
        <p className="text-[0.875rem] font-bold">Example layout · not live people</p>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold text-secondary-foreground">
          10 of 10 assigned
        </span>
      </div>
      <ul className="divide-y divide-border">
        {people.map((p) => (
          <li key={p.name} className="flex items-center gap-3 p-4">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-[0.6875rem] font-bold"
            >
              {p.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.8125rem] font-semibold">
                {p.name} <span className="font-normal text-muted-foreground">· {p.lang}</span>
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                <span className="block h-full rounded-full bg-electric" style={{ width: `${p.done}%` }} />
              </div>
            </div>
            <span className="w-20 shrink-0 text-right text-[0.6875rem] font-semibold text-muted-foreground">{p.stage}</span>
            <span className="w-9 shrink-0 text-right text-[0.6875rem] font-bold tabular-nums">{p.done}%</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-border bg-secondary/60 p-3 text-[0.75rem]">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Timer className="size-3.5" strokeWidth={2} aria-hidden="true" />
          Due Friday, 18:00 IST
        </span>
        <span className="flex items-center gap-1.5 font-semibold">
          <Users className="size-3.5" strokeWidth={2} aria-hidden="true" />
          Review by 2
        </span>
      </div>
    </div>
  )
}

/* ── The verification card. ───────────────────────────────────────────────── */
export function VerificationCard({ className }: { className?: string }) {
  const checks = [
    { icon: Fingerprint, label: 'Account', note: 'The email used to sign in' },
    { icon: BadgeCheck, label: 'Application', note: 'The name, note, and resume the trainer submits' },
    { icon: Languages, label: 'Language', note: 'Whatever they enter. It is not tested by a reviewer' },
  ]
  return (
    <div className={cn('rounded-xl border border-border bg-card p-5 shadow-raised', className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[0.875rem] font-bold">
          <UserCheck className="size-4" strokeWidth={2} aria-hidden="true" />
          Profile
        </p>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold">Account</span>
      </div>
      <ul className="mt-4 space-y-3">
        {checks.map((c) => (
          <li key={c.label} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary">
              <c.icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.8125rem] font-semibold">{c.label}</p>
              <p className="text-[0.75rem] leading-snug text-muted-foreground">{c.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── Notifications, used in the dashboard preview. ────────────────────────── */
export function Notifications() {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="flex items-center gap-2 text-[0.875rem] font-bold">
        <BellDot className="size-4" strokeWidth={2} aria-hidden="true" />
        Updates
      </p>
      <ul className="mt-2 space-y-2 text-[0.75rem]">
        {[
          ['Skills test passed', 'Hindi evaluation · 88 / 100'],
          ['Batch assigned', '4 items, due Friday'],
          ['Reviewed ', '3 approved, 1 returned with a note'],
        ].map(([t, b]) => (
          <li key={t} className="border-b border-dashed border-border pb-2 last:border-0 last:pb-0">
            <p className="font-semibold">{t}</p>
            <p className="text-muted-foreground">{b}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── The charts: drawn in divs so no chart library is loaded. ─────────────── */
export function TinyBars({
  values,
  label,
  className,
}: {
  values: number[]
  label: string
  className?: string
}) {
  const max = Math.max(...values)
  return (
    <div className={className}>
      <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
        {values.map((v, i) => (
          <span
            key={i}
            className="flex-1 rounded-t bg-electric/75 transition-colors hover:bg-electric"
            style={{ height: `${(v / max) * 100}%` }}
            title={`${v}%`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[0.6875rem] text-muted-foreground">{label}</p>
    </div>
  )
}

/* A line drawn from real numbers, as an inline SVG path. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const d = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100
      const y = 30 - ((v - min) / Math.max(1, max - min)) * 26
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <div>
      <svg viewBox="0 0 100 32" className="h-12 w-full" preserveAspectRatio="none" aria-hidden="true">
        <path d={d} fill="none" stroke="var(--electric)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        <path d={`${d} L100 32 L0 32 Z`} fill="var(--electric)" fillOpacity="0.12" />
      </svg>
      <p className="mt-1 text-[0.6875rem] text-muted-foreground">{label}</p>
    </div>
  )
}

/* ── A small carousel: three built panels, arrows, dots, keyboard-safe. ───── */
export function Carousel({ panels }: { panels: { title: string; body: string; node: ReactNode }[] }) {
  const [i, setI] = useState(0)
  const n = panels.length
  const go = (d: number) => setI((v) => (v + d + n) % n)

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-border bg-background shadow-raised">
        <div
          className="flex transition-transform duration-[var(--motion-slow)] ease-[var(--ease-out)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${i * 100}%)` }}
          aria-live="polite"
        >
          {panels.map((p) => (
            <div key={p.title} className="w-full shrink-0 p-5 sm:p-6">
              <p className="text-[0.9375rem] font-bold">{p.title}</p>
              <p className="mt-1 max-w-md text-[0.8125rem] text-muted-foreground">{p.body}</p>
              <div className="mt-4">{p.node}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex gap-1.5" role="group" aria-label="Choose a card">
          {panels.map((p, idx) => (
            <button
              key={p.title}
              type="button"
              onClick={() => setI(idx)}
              aria-label={`Show: ${p.title}`}
              aria-pressed={i === idx}
              className={cn('h-2 rounded-full transition-all', i === idx ? 'w-6 bg-foreground' : 'w-2 bg-border hover:bg-muted-foreground')}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            className="grid size-10 place-items-center rounded-md border border-input transition-colors hover:bg-secondary"
          >
            <ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Previous card</span>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="grid size-10 place-items-center rounded-md border border-input transition-colors hover:bg-secondary"
          >
            <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Next card</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── A reveal that plays once, when the group first reaches the viewport. ─── */
export function RevealList({
  children,
  count,
  className,
}: {
  children: (i: number, active: boolean) => ReactNode
  count: number
  className?: string
}) {
  const seq = useRevealSequence(count, 80)
  return (
    <div ref={seq.ref as React.RefObject<HTMLDivElement>} className={className}>
      {Array.from({ length: count }, (_, i) => children(i, seq.active > i))}
    </div>
  )
}

/* ── Form primitives, shared by the four forms on the site. ──────────────── */
export type Field = {
  id: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'number'
  placeholder?: string
  hint?: string
  required?: boolean
  options?: string[]
  textarea?: boolean
  half?: boolean
}

const inputClass =
  'mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-[0.875rem] placeholder:text-muted-foreground/70 hover:border-foreground/35 focus-visible:border-foreground'

export function TextField({
  field,
  value,
  error,
  onChange,
}: {
  field: Field
  value: string
  error?: string
  onChange: (v: string) => void
}) {
  return (
    <div className={field.half ? 'sm:col-span-1' : 'sm:col-span-2'}>
      <label htmlFor={field.id} className="text-[0.8125rem] font-semibold">
        {field.label}
        {field.required ? <span className="ml-1 text-muted-foreground">*</span> : <span className="ml-1 text-[0.6875rem] font-normal text-muted-foreground">optional</span>}
      </label>
      {field.options ? (
        <select
          id={field.id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field.id}-error` : field.hint ? `${field.id}-hint` : undefined}
          className={inputClass}
        >
          <option value="">Choose one</option>
          {field.options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      ) : field.textarea ? (
        <textarea
          id={field.id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={4}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field.id}-error` : field.hint ? `${field.id}-hint` : undefined}
          className={inputClass}
        />
      ) : (
        <input
          id={field.id}
          type={field.type ?? 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field.id}-error` : field.hint ? `${field.id}-hint` : undefined}
          className={inputClass}
        />
      )}
      {error ? (
        <p id={`${field.id}-error`} className="mt-1.5 text-[0.75rem] font-semibold text-destructive">
          {error}
        </p>
      ) : field.hint ? (
        <p id={`${field.id}-hint`} className="mt-1.5 text-[0.75rem] text-muted-foreground">{field.hint}</p>
      ) : null}
    </div>
  )
}

export function FormNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-dashed border-input bg-secondary p-3 text-[0.75rem] leading-relaxed text-muted-foreground">
      <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export function SuccessPanel({
  title,
  children,
  reset,
  resetLabel = 'Start again',
}: {
  title: string
  children: ReactNode
  reset: () => void
  resetLabel?: string
}) {
  return (
    <div
      role="status"
      className="rounded-lg border border-border bg-card p-5 shadow-raised motion-safe:animate-[rise-in_var(--motion-slow)_var(--ease-out)_backwards]"
    >
      <p className="flex items-center gap-2 font-display text-base font-extrabold">
        <span className="grid size-6 place-items-center rounded-full bg-electric text-electric-foreground">
          <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
        {title}
      </p>
      <div className="mt-3 space-y-2 text-[0.8125rem] leading-relaxed text-muted-foreground">{children}</div>
      <button
        type="button"
        onClick={reset}
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] font-semibold underline underline-offset-4"
      >
        {resetLabel}
        <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  )
}

/* ── An empty state that says what would fill it. ────────────────────────── */
export function EmptyState({
  icon: Icon = ScrollText,
  title,
  body,
  action,
}: {
  icon?: typeof ScrollText
  title: string
  body: string
  action?: { to: string; label: string }
}) {
  return (
    <div className="rounded-lg border border-dashed border-input bg-secondary/60 p-6 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
        <Icon className="size-5" strokeWidth={2} aria-hidden="true" />
      </span>
      <h3 className="mt-3 font-display text-base font-bold">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] text-muted-foreground">{body}</p>
      {action && (
        <Link
          to={action.to}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] font-semibold underline underline-offset-4"
        >
          {action.label}
          <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
