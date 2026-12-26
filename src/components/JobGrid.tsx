import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Clock, Languages, Search, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categories as examples, type Project } from '@/data/projects'

/* The project cards, and the searchable grid the home page and the browse route
   both use. Filters are real state: a work type, a language and a phrase all
   narrow the same list, and the empty state names what to loosen. */

const kinds = ['All work', 'Annotation', 'Evaluation', 'Transcription', 'Multilingual', 'Prompting'] as const
const langs = ['Any language', 'English', 'Hindi', 'Tamil', 'Bengali', 'Marathi', 'Telugu'] as const

const statusTone: Record<Project['status'], string> = {
  Open: 'bg-electric/12 text-foreground ring-electric/30',
  Shortlisted: 'bg-secondary text-secondary-foreground ring-border',
  Submitted: 'bg-foreground text-background ring-transparent',
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="flex h-full flex-col rounded-lg border border-border bg-card p-4 shadow-raised transition-transform duration-[var(--motion-fast)] ease-[var(--ease-out)] hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.625rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          {project.category}
        </span>
        <span
          className={cn('rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ring-1 ring-inset', statusTone[project.status])}
        >
          Example
        </span>
      </div>
      <h3 className="mt-2 text-[1rem] leading-snug font-extrabold">{project.title}</h3>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">{project.blurb}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {project.skills.map((s) => (
          <li key={s} className="rounded-sm bg-secondary px-2 py-0.5 text-[0.6875rem] font-medium text-secondary-foreground">
            {s}
          </li>
        ))}
      </ul>
      <dl className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-3 text-[0.75rem]">
        <div>
          <dt className="text-muted-foreground">Budget</dt>
          <dd className="mt-0.5 flex items-center gap-1 font-semibold">
            <Wallet className="size-3.5" strokeWidth={2} aria-hidden="true" />
            {project.budget}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Level</dt>
          <dd className="mt-0.5 font-semibold">{project.level}</dd>
        </div>
      </dl>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
          <Clock className="size-3" strokeWidth={2} aria-hidden="true" />
          {project.posted}
        </span>
        <Link
          to="/find-jobs"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-input px-3 text-[0.75rem] font-semibold transition-colors hover:bg-secondary"
        >
          {project.status === 'Open' ? 'Apply' : 'View'}
          <ArrowRight className="size-3" strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export function JobGrid({ limit, showSearch = true }: { limit?: number; showSearch?: boolean }) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<(typeof kinds)[number]>('All work')
  const [language, setLanguage] = useState<(typeof langs)[number]>('Any language')

  const reset = () => {
    setQuery('')
    setKind('All work')
    setLanguage('Any language')
  }

  const needle = query.trim().toLowerCase()
  const results = examples.filter((p) => {
    if (kind !== 'All work' && p.category !== kind) return false
    if (language !== 'Any language' && p.language !== language) return false
    if (needle && !`${p.title} ${p.blurb} ${p.search} ${p.skills.join(' ')} ${p.language}`.toLowerCase().includes(needle)) return false
    return true
  })

  const shown = limit ? results.slice(0, limit) : results
  const filtered = kind !== 'All work' || language !== 'Any language' || query !== ''

  return (
    <div>
      {showSearch && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-raised">
          <div className="relative">
            <label htmlFor="job-search" className="text-[0.75rem] font-bold">Search projects</label>
            <Search className="pointer-events-none absolute top-[2.15rem] left-3 size-4 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
            <input
              id="job-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="A skill, a language or a work type"
              className="mt-1.5 h-11 w-full rounded-md border border-input bg-background pr-3 pl-9 text-sm placeholder:text-muted-foreground/70 hover:border-foreground/35"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Work type">
            {kinds.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={cn(
                  'inline-flex min-h-9 items-center rounded-full border px-3 text-[0.75rem] font-semibold transition-colors',
                  kind === k
                    ? 'border-transparent bg-foreground text-background'
                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                )}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="job-language" className="sr-only">Language</label>
            <select
              id="job-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as (typeof langs)[number])}
              className="h-10 min-w-40 flex-1 rounded-md border border-input bg-background px-3 text-[0.8125rem] hover:border-foreground/35 sm:flex-none"
            >
              {langs.map((l) => <option key={l}>{l}</option>)}
            </select>
            {filtered && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-10 items-center text-[0.75rem] font-semibold underline underline-offset-4"
              >
                Clear filters
              </button>
            )}
            <p className="ml-auto text-[0.75rem] text-muted-foreground" aria-live="polite">
              {shown.length} of {examples.length} examples
            </p>
          </div>
        </div>
      )}

      {shown.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-input bg-secondary/60 p-8 text-center">
          <span className="mx-auto grid size-10 place-items-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
            <Languages className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-display text-base font-bold">Nothing matches that combination yet</h3>
          <p className="mx-auto mt-1 text-[0.8125rem] text-muted-foreground">
            Clear the language filter first — most projects here run in English or Hindi.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 inline-flex min-h-11 items-center rounded-md bg-foreground px-4 text-[0.8125rem] font-semibold text-background"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 rounded-lg bg-primary p-4 text-primary-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2.5 text-[0.8125rem] text-primary-foreground/85">
          <BadgeCheck className="mt-0.5 size-4 shrink-0 text-electric-light" strokeWidth={2} aria-hidden="true" />
          These are examples of how a role is described. They are not open requisitions.
        </p>
        <Link
          to="/become-trainer"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md bg-electric px-4 text-[0.8125rem] font-semibold text-electric-foreground"
        >
          Start verification
          <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
