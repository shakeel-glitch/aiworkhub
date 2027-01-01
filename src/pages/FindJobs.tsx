import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Building2,
  Check,
  Clock,
  ExternalLink,
  Filter,
  Globe,
  Languages,
  Loader2,
  Search,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { EmptyState, Section } from '@/components/Sections'
import { languages, type Project } from '@/data/projects'
import { fetchProjects } from '@/lib/db'
import { ApplyJobModal } from '@/components/ApplyJobModal'
import { AutoApplyModal } from '@/components/AutoApplyModal'
import { JobIngestionModal } from '@/components/JobIngestionModal'
import { openExternalUrl } from '@/lib/nativeBridge'
import {
  fetchExternalJobs,
  recordJobClickAndGetUrl,
  saveExternalJob,
  removeSavedExternalJob,
  getSavedExternalJobs,
  readPublicJobCheck,
  type ExternalJob,
  type PublicJobCheck,
} from '@/lib/externalJobs'
import { globalJobSearch } from '@/lib/intelligence/searchEngine'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  deleteSavedSearch,
  loadSavedSearches,
  renameSavedSearch,
  saveSavedSearch,
  type SavedJobSearch,
} from '@/lib/savedSearches.mjs'

function ProjectCard({
  p,
  applied,
  onApply,
}: {
  p: Project
  applied: boolean
  onApply: (p: Project) => void
}) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-raised">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[0.6875rem] font-semibold text-secondary-foreground">
            {p.level}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground">
            <Clock className="size-3" strokeWidth={2.25} aria-hidden="true" />
            {p.posted}
          </span>
        </div>
        <h3 className="mt-3 text-[1.125rem] leading-snug font-bold">
          <Link to={`/job/${p.id}`} className="hover:text-electric transition-colors">
            {p.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted-foreground">{p.blurb}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {p.skills.map((s) => (
            <li key={s} className="rounded-md bg-secondary px-2 py-1 text-[0.6875rem] font-medium text-secondary-foreground">
              {s}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <dl className="grid grid-cols-2 gap-2 text-[0.75rem]">
          <div>
            <dt className="text-muted-foreground">Budget</dt>
            <dd className="flex items-center gap-1 font-semibold">
              <Wallet className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
              {p.budget}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Language</dt>
            <dd className="flex items-center gap-1 font-semibold">
              <Languages className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
              {p.language}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
            <BadgeCheck className="size-3.5 text-electric" strokeWidth={2.25} aria-hidden="true" />
            {p.companyName || 'Posted on AI WorkHub'}
          </p>

          {applied ? (
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-electric/15 px-3.5 text-[0.8125rem] font-semibold text-electric">
              <Check className="size-3.5" strokeWidth={3} />
              Applied
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onApply(p)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-foreground px-3.5 text-[0.8125rem] font-semibold text-background transition-opacity hover:opacity-90"
            >
              {p.status === 'Open' ? 'Apply Now' : 'View'}
              <ArrowUpRight className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function ExternalJobCard({
  job,
  isSaved,
  onToggleSave,
  onApplyExternal,
}: {
  job: ExternalJob
  isSaved: boolean
  onToggleSave: (job: ExternalJob) => void
  onApplyExternal: (job: ExternalJob) => void
}) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-raised transition-all hover:border-electric/50">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-electric/15 px-2.5 py-1 text-[0.6875rem] font-bold text-electric">
              <Building2 className="size-3" />
              {job.sourceName}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.6875rem] font-medium text-secondary-foreground">
              {job.category}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleSave(job)}
            title={isSaved ? 'Remove from saved' : 'Save job'}
            className="text-muted-foreground hover:text-electric transition-colors p-1"
          >
            {isSaved ? (
              <BookmarkCheck className="size-4 text-electric fill-electric" />
            ) : (
              <Bookmark className="size-4" />
            )}
          </button>
        </div>

        <h3 className="mt-3 text-[1.125rem] leading-snug font-bold">
          <Link to={`/job/${job.id}`} className="hover:text-electric transition-colors">
            {job.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted-foreground">
          {job.blurb}
        </p>

        <ul className="mt-3 flex flex-wrap gap-1.5">
          {Array.from(new Set(job.skills)).map((s, idx) => (
            <li key={`${s}-${idx}`} className="rounded-md bg-secondary px-2 py-0.5 text-[0.6875rem] font-medium text-secondary-foreground">
              {s}
            </li>
          ))}
          {Array.from(new Set(job.languages)).map((l, idx) => (
            <li key={`${l}-${idx}`} className="rounded-md border border-border px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
              {l}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <dl className="grid grid-cols-2 gap-2 text-[0.75rem]">
          <div>
            <dt className="text-muted-foreground">Compensation</dt>
            <dd className="font-semibold text-foreground">
              {job.compensation || 'Not listed'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Location</dt>
            <dd className="flex items-center gap-1 font-semibold text-foreground">
              <Globe className="size-3 text-muted-foreground" />
              {job.location}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border/60 pt-3">
          <Link
            to={`/job/${job.id}`}
            className="text-[0.75rem] font-semibold text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
          >
            Read details
          </Link>
          <button
            type="button"
            onClick={() => onApplyExternal(job)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-electric px-3.5 text-[0.8125rem] font-bold text-electric-foreground transition-all hover:bg-electric/90 shadow-sm"
          >
            Open employer site
            <ExternalLink className="size-3.5" />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function FindJobs() {
  const [activeTab, setActiveTab] = useState<'external' | 'internal'>('external')
  const [projectList, setProjectList] = useState<Project[]>([])
  const [externalJobs, setExternalJobs] = useState<ExternalJob[]>([])
  const [jobCheck, setJobCheck] = useState<PublicJobCheck | null>(() => readPublicJobCheck())
  const sources = useMemo(() => {
    const map = new Map<string, string>()
    for (const job of externalJobs) {
      if (!job.sourceId || map.has(job.sourceId)) continue
      map.set(job.sourceId, job.sourceName || job.company || job.sourceId)
    }
    return Array.from(map, ([id, name]) => ({ id, name }))
  }, [externalJobs])
  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set())
  const [selectedJobForApply, setSelectedJobForApply] = useState<{
    id: string
    title: string
    budget: string
    sourceName?: string
    defaultLanguage?: string
  } | null>(null)

  // Filter States
  const [searchParams] = useSearchParams()
  const [q, setQ] = useState(searchParams.get('q') || '')
  const [selectedSource, setSelectedSource] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [language, setLanguage] = useState('Any language')
  const [level, setLevel] = useState('Any level')
  const [skill, setSkill] = useState('All work types')
  const [openOnly, setOpenOnly] = useState(false)
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [savedSearches, setSavedSearches] = useState<SavedJobSearch[]>([])
  const [savedSearchName, setSavedSearchName] = useState('')
  const [selectedSavedSearchId, setSelectedSavedSearchId] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showAutoApplyModal, setShowAutoApplyModal] = useState(false)
  const [showIngestionModal, setShowIngestionModal] = useState(false)
  const [aiFetching, setAiFetching] = useState(false)

  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    setSavedSearches(loadSavedSearches(window.localStorage))
  }, [])

  const currentSearchFilters = () => ({
    activeTab,
    q,
    selectedSource,
    selectedCategory,
    language,
    level,
    skill,
    openOnly,
    remoteOnly,
  })

  function handleSaveSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = saveSavedSearch(window.localStorage, {
      name: savedSearchName,
      filters: currentSearchFilters(),
    })
    if (!result.ok) {
      toast.error(result.reason === 'duplicate'
        ? 'A saved search already uses that name.'
        : 'Enter a name and try again.')
      return
    }
    setSavedSearches(result.searches)
    const created = result.searches[result.searches.length - 1]
    setSelectedSavedSearchId(created.id)
    toast.success('Search saved on this device.')
  }

  function handleLoadSavedSearch() {
    const saved = savedSearches.find((item) => item.id === selectedSavedSearchId)
    if (!saved) return
    const filters = saved.filters
    setActiveTab(filters.activeTab)
    setQ(filters.q)
    setSelectedSource(filters.selectedSource)
    setSelectedCategory(filters.selectedCategory)
    setLanguage(filters.language)
    setLevel(filters.level)
    setSkill(filters.skill)
    setOpenOnly(filters.openOnly)
    setRemoteOnly(filters.remoteOnly)
    toast.success(`Loaded “${saved.name}”.`)
  }

  function handleRenameSavedSearch() {
    if (!selectedSavedSearchId) return
    const result = renameSavedSearch(window.localStorage, selectedSavedSearchId, savedSearchName)
    if (!result.ok) {
      toast.error(result.reason === 'duplicate'
        ? 'Another saved search already uses that name.'
        : 'Enter a valid name.')
      return
    }
    setSavedSearches(result.searches)
    toast.success('Saved search renamed.')
  }

  function handleDeleteSavedSearch() {
    if (!selectedSavedSearchId) return
    const result = deleteSavedSearch(window.localStorage, selectedSavedSearchId)
    setSavedSearches(result)
    setSelectedSavedSearchId('')
    setSavedSearchName('')
    toast.success('Saved search deleted.')
  }

  async function handleAIFetch() {
    setAiFetching(true)
    try {
      const jobs = await fetchExternalJobs(undefined, { refreshPublic: true })
      setExternalJobs(jobs)
      toast.success(
        jobs.length > 0
          ? `${jobs.length} career-page roles are listed.`
          : 'No public board responded. Open roles from companies are unchanged.'
      )
    } catch {
      toast.error('Could not refresh career pages.')
    } finally {
      setAiFetching(false)
    }
  }

  useEffect(() => {
    document.title = 'AI training jobs — AI WorkHub'
    let cancelled = false

    async function loadData() {
      try {
        const cached = JSON.parse(localStorage.getItem('aiwh_platform_projects') || '[]')
        if (!cancelled && Array.isArray(cached) && cached.length > 0) setProjectList(cached)
      } catch {}
      if (!cancelled) setLoading(false)

      try {
        const fetchedInternal = await fetchProjects()
        if (cancelled) return
        setProjectList(fetchedInternal)
      } catch (err) {
        console.error('Failed to load platform roles:', err)
      }

      try {
        const fetchedExternal = await fetchExternalJobs()
        if (cancelled) return
        setExternalJobs(fetchedExternal)
        if (user) {
          const saved = await getSavedExternalJobs(user.uid)
          if (!cancelled) setSavedJobIds(new Set(saved.map((s) => s.jobId)))
        }
      } catch (err) {
        console.error('Failed to load imported listings:', err)
      }
    }
    loadData()

    const onPosted = () => {
      fetchProjects().then((projects) => {
        if (!cancelled) setProjectList(projects)
      })
    }
    const onPublicJobs = (event: Event) => {
      const detail = (event as CustomEvent<PublicJobCheck>).detail
      if (detail) setJobCheck(detail)
      fetchExternalJobs().then((jobs) => {
        if (!cancelled) setExternalJobs(jobs)
      })
    }
    window.addEventListener('aiwh:project_posted', onPosted)
    window.addEventListener('aiwh:public_jobs_refreshed', onPublicJobs)
    return () => {
      cancelled = true
      window.removeEventListener('aiwh:project_posted', onPosted)
      window.removeEventListener('aiwh:public_jobs_refreshed', onPublicJobs)
    }
  }, [user])

  function handleApplyInternal(p: Project) {
    if (!user) {
      toast.info('Please sign in to submit your application and resume.')
      navigate('/login')
      return
    }

    setSelectedJobForApply({
      id: p.id,
      title: p.title,
      budget: p.budget,
      defaultLanguage: p.language,
    })
  }

  async function handleApplyExternal(job: ExternalJob) {
    toast.info(`Redirecting to official portal for ${job.sourceName}...`)
    const targetUrl = await recordJobClickAndGetUrl(job, user?.uid)
    await openExternalUrl(targetUrl)
  }

  async function handleToggleSave(job: ExternalJob) {
    if (!user) {
      toast.info('Please sign in to save external jobs to your dashboard.')
      return
    }

    if (savedJobIds.has(job.id)) {
      await removeSavedExternalJob(user.uid, job.id)
      setSavedJobIds((prev) => {
        const next = new Set(prev)
        next.delete(job.id)
        return next
      })
      toast.success('Removed from saved jobs')
    } else {
      await saveExternalJob(user.uid, job)
      setSavedJobIds((prev) => new Set([...prev, job.id]))
      toast.success(`Saved "${job.title}" to your dashboard!`)
    }
  }

  // Filter internal projects
  const internalResults = projectList.filter((p) => {
    const needle = q.trim().toLowerCase()
    const hay = `${p.title} ${p.blurb} ${p.skills.join(' ')} ${p.language} ${p.category}`.toLowerCase()
    if (needle && !hay.includes(needle)) return false
    if (language !== 'Any language' && p.language !== language) return false
    if (level !== 'Any level' && p.level !== level) return false
    if (skill !== 'All work types' && p.category !== skill) return false
    if (openOnly && p.status !== 'Open') return false
    return true
  })

  useEffect(() => {
    if (externalJobs.length > 0) {
      globalJobSearch.rebuildIndex(externalJobs)
    }
  }, [externalJobs])

  // Filter external jobs using V7 Hybrid BM25 + Vector Search Engine when query is present
  const externalResults = (() => {
    const trimmedQ = q.trim()
    if (trimmedQ) {
      const searchHits = globalJobSearch.search({
        query: trimmedQ,
        category: selectedCategory !== 'All' ? (selectedCategory as any) : undefined,
        isRemoteOnly: remoteOnly,
        limit: 100,
      })
      return searchHits
        .map((h) => h.job)
        .filter((j) => {
          if (selectedSource !== 'all' && j.sourceId !== selectedSource) return false
          if (language !== 'Any language' && !j.languages.includes(language)) return false
          return true
        })
    }

    return externalJobs.filter((j) => {
      if (selectedSource !== 'all' && j.sourceId !== selectedSource) return false
      if (selectedCategory !== 'All' && j.category !== selectedCategory) return false
      if (language !== 'Any language' && !j.languages.includes(language)) return false
      if (remoteOnly && !j.isRemote) return false
      return true
    })
  })()

  // Canonical Deduplication: Consolidate syndicated jobs across providers into single verified cards
  const canonicalExternalResults = (() => {
    const seen = new Set<string>()
    return externalResults.filter((j) => {
      const key = `${j.company.toLowerCase().trim()}|${j.title.toLowerCase().trim()}|${j.externalJobId || j.canonicalApplicationUrl || ''}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  })()

  const resetFilters = () => {
    setQ('')
    setSelectedSource('all')
    setSelectedCategory('All')
    setLanguage('Any language')
    setLevel('Any level')
    setSkill('All work types')
    setOpenOnly(false)
    setRemoteOnly(false)
  }

  const activeCount =
    (selectedSource !== 'all' ? 1 : 0) +
    (selectedCategory !== 'All' ? 1 : 0) +
    (language !== 'Any language' ? 1 : 0) +
    (level !== 'Any level' ? 1 : 0) +
    (skill !== 'All work types' ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (remoteOnly ? 1 : 0)

  return (
    <main>
      <div className="border-b border-border bg-secondary/40 py-10">
        <div className="mx-auto w-full max-w-content px-gutter">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-[clamp(1.9rem,3.8vw,2.8rem)]">AI training jobs</h1>
              <p className="mt-2 max-w-xl text-[0.9375rem] text-muted-foreground">
                Two lists. Jobs posted here, and jobs copied from employer career pages. Career-page applications open on the employer’s site.
              </p>
            </div>
            <Link
              to="/signup?role=company"
              className="inline-flex min-h-11 items-center rounded-md bg-electric px-4 text-sm font-semibold text-electric-foreground"
            >
              Post a role
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm">
            <div>
              <p className="text-sm font-bold text-foreground">
                {projectList.length} open roles · {externalJobs.length} career-page roles
              </p>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                Use “Jobs on this site” to apply with your account. Use “Career pages” to open the employer’s listing. Sales and unrelated roles are left off. Career pages refresh every 10 minutes.
                {jobCheck ? ` Last check ${new Date(jobCheck.checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, ${jobCheck.added} new.` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowIngestionModal(true)}
                className="inline-flex min-h-10 items-center rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-secondary"
              >
                Import a link
              </button>
              <button
                type="button"
                disabled={aiFetching}
                onClick={handleAIFetch}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-secondary disabled:opacity-50"
              >
                {aiFetching ? <Loader2 className="size-3.5 animate-spin" /> : null}
                Refresh career pages
              </button>
            </div>
          </div>

          {/* Module Switcher Tabs */}
          <div className="mt-8 flex max-w-md rounded-lg border border-border bg-card p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab('internal')}
              className={cn(
                'flex-1 rounded-md py-2.5 text-xs font-semibold transition-all',
                activeTab === 'internal'
                  ? 'bg-primary text-primary-foreground shadow'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Jobs on this site ({projectList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('external')}
              className={cn(
                'flex-1 rounded-md py-2.5 text-xs font-semibold transition-all',
                activeTab === 'external'
                  ? 'bg-primary text-primary-foreground shadow'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Career pages ({externalJobs.length})
            </button>
          </div>

          {activeTab === 'external' && (
            <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
              <BadgeCheck className="size-3.5 text-electric shrink-0" />
              <span>
                These titles and apply links come from public Greenhouse and Lever boards, or from a link someone imported. Pay is shown only when the employer published it.
              </span>
            </div>
          )}

          {/* Search bar */}
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="mt-5 flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by role, company or location"
                className="h-11 w-full rounded-lg border border-input bg-card pr-3 pl-10 text-sm placeholder:text-muted-foreground hover:border-foreground/35 shadow-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-input bg-card px-4 text-[0.875rem] font-semibold lg:hidden shadow-xs"
            >
              <SlidersHorizontal className="size-4" strokeWidth={2} aria-hidden="true" />
              Filters{activeCount > 0 ? ` (${activeCount})` : ''}
            </button>
          </form>

          <form
            onSubmit={handleSaveSearch}
            className="mt-4 grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.9fr)_auto_auto_auto]"
          >
            <input
              value={savedSearchName}
              onChange={(event) => setSavedSearchName(event.target.value)}
              maxLength={60}
              placeholder="Name this search"
              aria-label="Saved search name"
              className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-xs"
            />
            <select
              value={selectedSavedSearchId}
              onChange={(event) => {
                const id = event.target.value
                setSelectedSavedSearchId(id)
                const selected = savedSearches.find((item) => item.id === id)
                if (selected) setSavedSearchName(selected.name)
              }}
              aria-label="Choose a saved search"
              className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-xs"
            >
              <option value="">Saved searches ({savedSearches.length})</option>
              {savedSearches.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <button type="submit" className="h-10 rounded-md bg-foreground px-3 text-xs font-semibold text-background">
              Save search
            </button>
            <button
              type="button"
              disabled={!selectedSavedSearchId}
              onClick={handleLoadSavedSearch}
              className="h-10 rounded-md border border-input px-3 text-xs font-semibold disabled:opacity-40"
            >
              Load
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!selectedSavedSearchId || !savedSearchName.trim()}
                onClick={handleRenameSavedSearch}
                className="h-10 rounded-md border border-input px-3 text-xs font-semibold disabled:opacity-40"
              >
                Rename
              </button>
              <button
                type="button"
                disabled={!selectedSavedSearchId}
                onClick={handleDeleteSavedSearch}
                className="h-10 rounded-md border border-input px-3 text-xs font-semibold text-destructive disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </form>

          {/* Quick Source Filter Pills */}
          {activeTab === 'external' && sources.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedSource('all')}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-all',
                  selectedSource === 'all'
                    ? 'bg-foreground text-background shadow-xs'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}
              >
                All Sources ({externalJobs.length})
              </button>
              {sources.slice(0, 7).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSource(selectedSource === s.id ? 'all' : s.id)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold transition-all',
                    selectedSource === s.id
                      ? 'bg-foreground text-background shadow-xs'
                      : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-content gap-6 px-gutter py-6 sm:py-8 lg:grid-cols-[16rem_1fr] lg:gap-8">
        {/* Sidebar Filters */}
        <aside className={cn('lg:block', showFilters ? 'block' : 'hidden')}>
          <div className="rounded-xl border border-border bg-card p-4 lg:sticky lg:top-24 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <p className="flex items-center gap-2 text-[0.8125rem] font-bold">
                <Filter className="size-4 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                Filters
              </p>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-electric hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            {activeTab === 'external' ? (
              <>
                <div>
                  <label className="font-label text-[0.75rem] font-semibold">Source Provider</label>
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                  >
                    <option value="all">All Sources ({sources.length})</option>
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    id="filter-remote"
                    type="checkbox"
                    checked={remoteOnly}
                    onChange={(e) => setRemoteOnly(e.target.checked)}
                    className="size-4 rounded border-input"
                  />
                  <label htmlFor="filter-remote" className="text-xs">
                    Remote Only
                  </label>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="font-label text-[0.75rem] font-semibold">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                  >
                    {languages.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-label text-[0.75rem] font-semibold">Work Type</label>
                  <select
                    value={skill}
                    onChange={(e) => setSkill(e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-xs"
                  >
                    {['All work types', 'Annotation', 'Evaluation', 'Transcription', 'Multilingual', 'Prompting'].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>

              </>
            )}
          </div>
        </aside>

        {/* Listings Grid */}
        <div>
          <div className="flex items-baseline justify-between gap-3 mb-4">
            <p className="text-[0.8125rem] text-muted-foreground" role="status" aria-live="polite">
              {activeTab === 'external'
                ? `Showing ${externalResults.length} career-page roles`
                : `Showing ${internalResults.length} open roles`}
            </p>
            <span className="text-[0.75rem] text-muted-foreground">Bookmark a role to find it later</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="mr-2 size-5 animate-spin text-electric" />
              Loading listings...
            </div>
          ) : activeTab === 'external' ? (
            canonicalExternalResults.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {canonicalExternalResults.map((j) => (
                  <ExternalJobCard
                    key={j.id}
                    job={j}
                    isSaved={savedJobIds.has(j.id)}
                    onToggleSave={handleToggleSave}
                    onApplyExternal={handleApplyExternal}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title={externalJobs.length === 0 ? 'Career pages are unavailable right now' : 'No career-page roles match your search'}
                  body={externalJobs.length === 0
                    ? 'The employer boards did not return any matching roles. Use Refresh career pages to check again.'
                    : 'Clear the search or choose another company.'}
                  action={{ to: '/find-jobs', label: externalJobs.length === 0 ? 'See open roles' : 'Clear filters' }}
                />
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 inline-flex min-h-11 items-center text-[0.8125rem] font-semibold underline underline-offset-4"
                >
                  Reset all filters
                </button>
              </div>
            )
          ) : projectList.length === 0 ? (
            <EmptyState
              title="No open roles yet"
              body="When a recruiter posts a role, it shows up here. Sign in as a recruiter to publish the first one."
              action={{ to: '/signup?role=company', label: 'Post a role' }}
            />
          ) : internalResults.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {internalResults.map((p) => (
                <ProjectCard
                  key={p.id}
                  p={p}
                  applied={appliedIds.has(p.id)}
                  onApply={handleApplyInternal}
                />
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No direct projects match those filters"
                body="Try a different language or clear filters to see more projects."
                action={{ to: '/find-jobs', label: 'Clear the search' }}
              />
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex min-h-11 items-center text-[0.8125rem] font-semibold underline underline-offset-4"
              >
                Reset every filter
              </button>
            </div>
          )}
        </div>
      </div>

      <Section ground="band" labelledBy="jobs-cta">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <h2 id="jobs-cta" className="text-[clamp(1.5rem,2.8vw,2.1rem)]">Want job alerts for your skills?</h2>
            <p className="mt-2 max-w-lg text-muted-foreground">
              Save the languages and work types you want. The desk uses that profile when you look at open roles and career-page listings.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex min-h-12 items-center gap-2 rounded-md bg-electric px-5 text-[0.9375rem] font-semibold text-electric-foreground transition-colors hover:bg-electric/90"
          >
            Manage Job Preferences
            <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>
      </Section>
      {selectedJobForApply && (
        <ApplyJobModal
          jobId={selectedJobForApply.id}
          jobTitle={selectedJobForApply.title}
          jobBudget={selectedJobForApply.budget}
          sourceName={selectedJobForApply.sourceName}
          defaultLanguage={selectedJobForApply.defaultLanguage || 'Hindi'}
          onClose={() => setSelectedJobForApply(null)}
          onSuccess={() => {
            if (selectedJobForApply) {
              setAppliedIds((prev) => new Set([...prev, selectedJobForApply.id]))
            }
            setSelectedJobForApply(null)
          }}
        />
      )}

      {showIngestionModal && (
        <JobIngestionModal
          isAdmin={false}
          companyName="External Requisition"
          onClose={() => setShowIngestionModal(false)}
          onSuccess={async () => {
            setShowIngestionModal(false)
            const [refreshedJobs, refreshedProjects] = await Promise.all([
              fetchExternalJobs(),
              fetchProjects(),
            ])
            setExternalJobs(refreshedJobs)
            setProjectList(refreshedProjects)
          }}
        />
      )}

      {showAutoApplyModal && (
        <AutoApplyModal
          availableJobs={externalJobs}
          onClose={() => setShowAutoApplyModal(false)}
          onSuccess={() => {
            setShowAutoApplyModal(false)
            fetchProjects().then(setProjectList)
          }}
        />
      )}
    </main>
  )
}
