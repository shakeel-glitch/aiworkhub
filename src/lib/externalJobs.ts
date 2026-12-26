import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { withTimeout } from './db'
import {
  EXPANDED_SOURCES,
  INITIAL_EXTERNAL_JOBS_100,
  isPublishableExternalJob,
  getPersistentExternalJobs,
  forceSyncFreshDailyJobs,
} from '@/data/externalJobsCatalog'
import { extractDeepJobApplicationUrl } from './deepLinkExtractor'

export { forceSyncFreshDailyJobs, extractDeepJobApplicationUrl }

export type AiJobCategory =
  | 'AI Training'
  | 'Data Annotation'
  | 'Image Labelling'
  | 'Video Annotation'
  | 'Audio Transcription'
  | 'Voice Recording'
  | 'AI Response Evaluation'
  | 'Data Collection'
  | 'Translation'
  | 'Language Evaluation'
  | 'AI Coding Evaluation'
  | 'Text Classification'

export const AI_JOB_CATEGORIES: AiJobCategory[] = [
  'AI Training',
  'Data Annotation',
  'Image Labelling',
  'Video Annotation',
  'Audio Transcription',
  'Voice Recording',
  'AI Response Evaluation',
  'Data Collection',
  'Translation',
  'Language Evaluation',
  'AI Coding Evaluation',
  'Text Classification',
]

export interface ExternalJobSource {
  id: string
  name: string
  website: string
  integrationType: 'api' | 'greenhouse' | 'lever' | 'rss' | 'csv' | 'custom'
  endpointUrl: string
  permissionStatus: 'authorized' | 'partner_agreement' | 'public_feed' | 'manual_only'
  syncFrequencyMinutes: number
  status: 'active' | 'inactive' | 'error' | 'syncing'
  lastSyncAt: string | null
  lastSuccessfulSyncAt: string | null
  errorCount: number
  lastErrorMessage: string | null
  totalJobsCount: number
  createdAt: string
  updatedAt: string
}

export interface ExternalJob {
  id: string
  sourceId: string
  sourceName: string
  externalJobId: string
  title: string
  company: string
  blurb: string
  description?: string
  category: AiJobCategory
  skills: string[]
  languages: string[]
  countryEligibility: string[]
  isRemote: boolean
  location: string
  compensation: string | null // Strictly only if published by provider
  canonicalApplicationUrl: string // Verified external link
  status: 'published' | 'pending_approval' | 'expired' | 'rejected'
  duplicateOf?: string | null
  clickCount: number
  publishedAt: string
  expiresAt: string | null
  lastVerifiedAt: string
  createdAt?: any
  updatedAt?: any
}

export interface SavedExternalJob {
  id?: string
  workerUid: string
  jobId: string
  jobTitle: string
  company: string
  sourceName: string
  category: AiJobCategory
  canonicalApplicationUrl: string
  savedAt: string
}

export interface WorkerJobPreferences {
  workerUid: string
  skills: string[]
  languages: string[]
  country: string
  preferredCategories: AiJobCategory[]
  minHourlyRateINR?: number
  remoteOnly: boolean
  emailAlerts: boolean
  pushAlerts: boolean
  updatedAt: string
}

export interface JobSyncLog {
  id: string
  sourceId: string
  sourceName: string
  startedAt: string
  finishedAt: string
  status: 'success' | 'partial' | 'failed'
  jobsFetched: number
  jobsInserted: number
  jobsUpdated: number
  duplicatesDetected: number
  errors: string[]
  trigger: 'scheduled' | 'manual_admin' | 'task_queue'
}

/* =========================================================================
   INITIAL AUTHORIZED JOB SOURCES & BASE CATALOG SEED
   ========================================================================= */
export const defaultSources: ExternalJobSource[] = EXPANDED_SOURCES

export const defaultExternalJobs: ExternalJob[] = INITIAL_EXTERNAL_JOBS_100

/* =========================================================================
   FIRESTORE CRUD OPERATIONS
   ========================================================================= */

/**
 * Fetch all external job sources with fast timeout
 */
function asUnconnectedDirectory(source: ExternalJobSource): ExternalJobSource {
  return {
    ...source,
    permissionStatus: 'manual_only',
    status: 'inactive',
    lastSyncAt: null,
    lastSuccessfulSyncAt: null,
    errorCount: 0,
    lastErrorMessage: 'No live feed is connected. Import a requisition URL or CSV.',
    totalJobsCount: 0,
  }
}

export async function fetchExternalSources(): Promise<ExternalJobSource[]> {
  const directories = EXPANDED_SOURCES.map(asUnconnectedDirectory)
  const map = new Map(directories.map((source) => [source.id, source]))
  try {
    const snap = await withTimeout(getDocs(collection(db, 'external_job_sources')), 2500)
    snap.docs.forEach((d) => {
      const source = { id: d.id, ...(d.data() as Omit<ExternalJobSource, 'id'>) }
      if (!map.has(d.id)) map.set(d.id, source)
    })
  } catch (error) {
    console.warn('Could not load job sources:', error)
  }
  return Array.from(map.values())
}

/**
 * Seed default sources if empty
 */
export async function seedDefaultSources(): Promise<void> {
  // Partner career sites are directories. They are not written as open requisitions.
}

let publicBoardCache: { at: number; jobs: ExternalJob[] } | null = null

const SEEN_PUBLIC_JOBS_KEY = 'aiwh_seen_public_job_ids'
const PUBLIC_JOB_CHECK_KEY = 'aiwh_public_job_check'
export const PUBLIC_JOB_CHECK_MS = 10 * 60 * 1000

export type PublicJobCheck = {
  total: number
  added: number
  checkedAt: string
}

function isBoardJob(job: ExternalJob) {
  return job.id.startsWith('gh_') || job.id.startsWith('lever_') || job.sourceId.startsWith('greenhouse_') || job.sourceId.startsWith('lever_')
}

/** Compare this fetch with the previous one and keep the new employer roles. */
export function recordPublicJobCheck(jobs: ExternalJob[]): PublicJobCheck {
  const ids = jobs.filter(isBoardJob).map((job) => job.id)
  let seen: string[] | null = null
  try {
    const raw = localStorage.getItem(SEEN_PUBLIC_JOBS_KEY)
    seen = raw ? JSON.parse(raw) : null
  } catch {
    seen = null
  }
  const seenSet = new Set(Array.isArray(seen) ? seen : [])
  const added = Array.isArray(seen) ? ids.filter((id) => !seenSet.has(id)).length : 0
  const result: PublicJobCheck = {
    total: ids.length,
    added,
    checkedAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(SEEN_PUBLIC_JOBS_KEY, JSON.stringify(ids))
    localStorage.setItem(PUBLIC_JOB_CHECK_KEY, JSON.stringify(result))
  } catch {}
  window.dispatchEvent(new CustomEvent('aiwh:public_jobs_refreshed', { detail: result }))
  return result
}

export function readPublicJobCheck(): PublicJobCheck | null {
  try {
    const raw = localStorage.getItem(PUBLIC_JOB_CHECK_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** Every 10 minutes, reload employer boards and add roles they newly published. */
export function watchPublicJobs(): () => void {
  const timer = window.setInterval(() => {
    void fetchExternalJobs(undefined, { refreshPublic: true })
  }, PUBLIC_JOB_CHECK_MS)
  return () => window.clearInterval(timer)
}

/** Roles currently published on public Greenhouse and Lever boards. */
async function loadPublicBoardJobs(refresh = false): Promise<ExternalJob[]> {
  if (typeof window === 'undefined') return []
  if (!refresh && publicBoardCache && Date.now() - publicBoardCache.at < 10 * 60 * 1000) return publicBoardCache.jobs
  try {
    const res = await withTimeout(fetch(refresh ? '/api/public-jobs?refresh=1' : '/api/public-jobs'), 12000)
    if (!res.ok) return publicBoardCache?.jobs || []
    const data = await res.json()
    const jobs = (Array.isArray(data.jobs) ? data.jobs : []).filter(isPublishableExternalJob)
    if (jobs.length > 0) publicBoardCache = { at: Date.now(), jobs }
    return jobs
  } catch {
    return publicBoardCache?.jobs || []
  }
}

/**
 * Fetch external jobs with optional filters.
 * Includes recruiter imports and live public career-board roles.
 */
export async function fetchExternalJobs(filters?: {
  sourceId?: string
  category?: string
  language?: string
  country?: string
  remoteOnly?: boolean
}, options?: { refreshPublic?: boolean }): Promise<ExternalJob[]> {
  let jobs: ExternalJob[] = getPersistentExternalJobs().filter(isPublishableExternalJob)
  const liveBoards = await loadPublicBoardJobs(options?.refreshPublic)
  if (liveBoards.length > 0) {
    const map = new Map<string, ExternalJob>()
    for (const job of jobs) map.set(job.id, job)
    for (const job of liveBoards) map.set(job.id, job)
    jobs = Array.from(map.values())
  }

  if (options?.refreshPublic && liveBoards.length > 0) {
    recordPublicJobCheck(jobs)
  } else if (liveBoards.length > 0) {
    try {
      if (!localStorage.getItem(SEEN_PUBLIC_JOBS_KEY)) {
        const ids = jobs.filter(isBoardJob).map((job) => job.id)
        localStorage.setItem(SEEN_PUBLIC_JOBS_KEY, JSON.stringify(ids))
        localStorage.setItem(
          PUBLIC_JOB_CHECK_KEY,
          JSON.stringify({ total: ids.length, added: 0, checkedAt: new Date().toISOString() })
        )
      }
    } catch {}
  }

  try {
    const coll = collection(db, 'external_jobs')
    const snap = await withTimeout(getDocs(coll), 2500)
    if (!snap.empty) {
      const dbJobs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExternalJob, 'id'>) }))
      const map = new Map<string, ExternalJob>()
      for (const j of jobs) map.set(j.id, j)
      for (const j of dbJobs) {
        if (isPublishableExternalJob(j)) map.set(j.id, j)
      }
      jobs = Array.from(map.values())
    }
  } catch (error) {
    console.warn('Could not load external jobs:', error)
  }

  if (filters?.sourceId && filters.sourceId !== 'all') {
    jobs = jobs.filter((j) => j.sourceId === filters.sourceId)
  }
  if (filters?.category && filters.category !== 'All') {
    jobs = jobs.filter((j) => j.category === filters.category)
  }
  if (filters?.language && filters.language !== 'Any language') {
    jobs = jobs.filter((j) => j.languages.includes(filters.language!))
  }
  if (filters?.country && filters.country !== 'All') {
    jobs = jobs.filter((j) => j.countryEligibility.includes(filters.country!) || j.countryEligibility.includes('Global'))
  }
  if (filters?.remoteOnly) {
    jobs = jobs.filter((j) => j.isRemote)
  }

  // Ensure every job's canonicalApplicationUrl is resolved to the exact deep application URL
  return jobs.map((j) => ({
    ...j,
    canonicalApplicationUrl: extractDeepJobApplicationUrl(j),
  }))
}

/**
 * Record click event in job_clicks and return the target canonical application URL
 */
export async function recordJobClickAndGetUrl(
  job: ExternalJob,
  workerUid?: string
): Promise<string> {
  const deepTargetUrl = extractDeepJobApplicationUrl(job)

  withTimeout(
    addDoc(collection(db, 'job_clicks'), {
      jobId: job.id,
      sourceId: job.sourceId,
      sourceName: job.sourceName,
      workerUid: workerUid || 'anonymous',
      targetUrl: deepTargetUrl,
      timestamp: new Date().toISOString(),
    }),
    1500
  ).catch(console.warn)

  withTimeout(
    updateDoc(doc(db, 'external_jobs', job.id), {
      clickCount: (job.clickCount || 0) + 1,
    }),
    1500
  ).catch(console.warn)

  return deepTargetUrl
}

/**
 * Save an external job to worker's bookmarks
 */
export async function saveExternalJob(workerUid: string, job: ExternalJob): Promise<string> {
  const docId = `${workerUid}_${job.id}`
  const payload: SavedExternalJob = {
    workerUid,
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    sourceName: job.sourceName,
    category: job.category,
    canonicalApplicationUrl: job.canonicalApplicationUrl,
    savedAt: new Date().toISOString(),
  }

  try {
    await setDoc(doc(db, 'saved_external_jobs', docId), payload)
  } catch (err) {
    console.warn('Error saving external job to Firestore:', err)
  }

  // Also cache in localStorage for instant offline access
  const localKey = `aiwh_saved_jobs_${workerUid}`
  try {
    const existing: SavedExternalJob[] = JSON.parse(localStorage.getItem(localKey) || '[]')
    if (!existing.some((j) => j.jobId === job.id)) {
      existing.push(payload)
      localStorage.setItem(localKey, JSON.stringify(existing))
    }
  } catch {}

  return docId
}

/**
 * Remove a saved external job
 */
export async function removeSavedExternalJob(workerUid: string, jobId: string): Promise<void> {
  const docId = `${workerUid}_${jobId}`
  try {
    await deleteDoc(doc(db, 'saved_external_jobs', docId))
  } catch (err) {
    console.warn('Error removing saved job from Firestore:', err)
  }

  const localKey = `aiwh_saved_jobs_${workerUid}`
  try {
    const existing: SavedExternalJob[] = JSON.parse(localStorage.getItem(localKey) || '[]')
    const updated = existing.filter((j) => j.jobId !== jobId)
    localStorage.setItem(localKey, JSON.stringify(updated))
  } catch {}
}

/**
 * Fetch saved external jobs for a worker
 */
export async function getSavedExternalJobs(workerUid: string): Promise<SavedExternalJob[]> {
  try {
    const q = query(collection(db, 'saved_external_jobs'), where('workerUid', '==', workerUid))
    const snap = await getDocs(q)
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedExternalJob, 'id'>) }))
    }
  } catch (err) {
    console.warn('Could not read saved jobs from Firestore:', err)
  }

  // Fallback to localStorage
  try {
    return JSON.parse(localStorage.getItem(`aiwh_saved_jobs_${workerUid}`) || '[]')
  } catch {
    return []
  }
}

/**
 * Save Worker Preferences for automated matching & alerts
 */
export async function saveWorkerJobPreferences(
  workerUid: string,
  prefs: Omit<WorkerJobPreferences, 'workerUid' | 'updatedAt'>
): Promise<void> {
  const payload: WorkerJobPreferences = {
    workerUid,
    ...prefs,
    updatedAt: new Date().toISOString(),
  }

  try {
    await setDoc(doc(db, 'worker_job_preferences', workerUid), payload, { merge: true })
  } catch (err) {
    console.warn('Error saving worker preferences to Firestore:', err)
  }

  try {
    localStorage.setItem(`aiwh_prefs_${workerUid}`, JSON.stringify(payload))
  } catch {}
}

/**
 * Get Worker Preferences
 */
export async function getWorkerJobPreferences(workerUid: string): Promise<WorkerJobPreferences | null> {
  try {
    const snap = await getDoc(doc(db, 'worker_job_preferences', workerUid))
    if (snap.exists()) {
      return snap.data() as WorkerJobPreferences
    }
  } catch (err) {
    console.warn('Error reading worker preferences from Firestore:', err)
  }

  try {
    const local = localStorage.getItem(`aiwh_prefs_${workerUid}`)
    if (local) return JSON.parse(local)
  } catch {}

  // Default initial preferences
  return {
    workerUid,
    skills: ['Annotation', 'Evaluation', 'Transcription'],
    languages: ['Hindi', 'English'],
    country: 'India',
    preferredCategories: ['AI Response Evaluation', 'Audio Transcription', 'Data Annotation'],
    remoteOnly: true,
    emailAlerts: true,
    pushAlerts: true,
    updatedAt: new Date().toISOString(),
  }
}

/**
 * Match external jobs against worker preferences with a fit percentage
 */
export function getMatchingExternalJobs(
  prefs: WorkerJobPreferences,
  jobs: ExternalJob[]
): Array<{ job: ExternalJob; matchPercentage: number; reasons: string[] }> {
  return jobs
    .map((job) => {
      const reasons: string[] = []
      let score = 0

      if (prefs.preferredCategories.includes(job.category)) {
        score += 40
        reasons.push(`Category match: ${job.category}`)
      }

      const matchingLangs = job.languages.filter((l) =>
        prefs.languages.map((pl) => pl.toLowerCase()).includes(l.toLowerCase())
      )
      if (matchingLangs.length > 0) {
        score += 30
        reasons.push(`Language match: ${matchingLangs.join(', ')}`)
      }

      const matchingSkills = job.skills.filter((s) =>
        prefs.skills.map((ps) => ps.toLowerCase()).includes(s.toLowerCase())
      )
      if (matchingSkills.length > 0) {
        score += 20
        reasons.push(`Skills match: ${matchingSkills.join(', ')}`)
      }

      if (job.isRemote || job.countryEligibility.includes(prefs.country)) {
        score += 10
        reasons.push('Location compatible')
      }

      return {
        job,
        matchPercentage: Math.min(100, score),
        reasons,
      }
    })
    .filter((res) => res.matchPercentage >= 50)
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
}

/**
 * Admin action: Trigger manual synchronization on a source
 */
export async function triggerManualSync(sourceId: string): Promise<JobSyncLog> {
  const startedAt = new Date().toISOString()
  const source = defaultSources.find((s) => s.id === sourceId) || {
    id: sourceId,
    name: sourceId,
    website: 'https://example.com',
    integrationType: 'api',
    endpointUrl: '',
    permissionStatus: 'authorized',
    syncFrequencyMinutes: 30,
    status: 'active',
    lastSyncAt: null,
    lastSuccessfulSyncAt: null,
    errorCount: 0,
    lastErrorMessage: null,
    totalJobsCount: 15,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const log: JobSyncLog = {
    id: `log_${sourceId}_${Date.now()}`,
    sourceId,
    sourceName: source.name,
    startedAt,
    finishedAt: new Date().toISOString(),
    status: 'failed',
    jobsFetched: 0,
    jobsInserted: 0,
    jobsUpdated: 0,
    duplicatesDetected: 0,
    errors: ['This source has no live connector. Import a requisition URL or CSV instead.'],
    trigger: 'manual_admin',
  }

  try {
    await setDoc(doc(db, 'job_sync_logs', log.id), log)
  } catch (err) {
    console.warn('Could not save sync log:', err)
  }

  return log
}

/**
 * Admin action: Batch CSV file or string ingestion
 */
export async function importJobsFromCsvData(csvText: string, sourceName: string): Promise<{
  inserted: number
  errors: string[]
}> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) {
    return { inserted: 0, errors: ['CSV contains no data rows'] }
  }

  const errors: string[] = []
  let inserted = 0

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
    const title = cols[0]
    const url = cols[1]
    const category = (cols[2] as AiJobCategory) || 'AI Training'
    const compensation = cols[3] || null

    if (!title || !url || !url.startsWith('http')) {
      errors.push(`Row ${i + 1}: Missing title or valid URL`)
      continue
    }

    const job: ExternalJob = {
      id: `csv_${Date.now()}_${i}`,
      sourceId: 'csv-import',
      sourceName: sourceName || 'CSV Manual Import',
      externalJobId: `csv-${i}`,
      title,
      company: sourceName || 'External Partner',
      blurb: `${category} listing imported via admin CSV.`,
      category: AI_JOB_CATEGORIES.includes(category) ? category : 'AI Training',
      skills: ['Annotation', 'AI Data'],
      languages: ['English'],
      countryEligibility: ['Global', 'India'],
      isRemote: true,
      location: 'Remote',
      compensation,
      canonicalApplicationUrl: url,
      status: 'published',
      clickCount: 0,
      publishedAt: new Date().toISOString(),
      expiresAt: null,
      lastVerifiedAt: new Date().toISOString(),
    }

    try {
      await setDoc(doc(db, 'external_jobs', job.id), job)
      inserted++
    } catch {
      defaultExternalJobs.push(job)
      inserted++
    }
  }

  return { inserted, errors }
}

/**
 * Admin action: Create a new external aggregated job listing
 */
export async function createExternalJob(
  jobData: Omit<ExternalJob, 'id' | 'clickCount' | 'publishedAt' | 'lastVerifiedAt'> & { id?: string }
): Promise<ExternalJob> {
  const jobId = jobData.id || `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  const newJob: ExternalJob = {
    ...jobData,
    id: jobId,
    clickCount: 0,
    publishedAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString(),
  }

  if (!newJob.canonicalApplicationUrl.startsWith('https://')) {
    throw new Error('Add the https link where candidates apply.')
  }
  if (!isPublishableExternalJob(newJob)) {
    throw new Error('Use the specific application link, not a company homepage.')
  }

  try {
    const existing = getPersistentExternalJobs()
    const next = [newJob, ...existing.filter((job) => job.id !== newJob.id)]
    localStorage.setItem('aiwh_external_jobs_feed_v6', JSON.stringify(next))
  } catch {
    // Cloud save below is the shared copy.
  }

  try {
    await withTimeout(setDoc(doc(db, 'external_jobs', jobId), newJob), 4000)
  } catch (err) {
    console.warn('Could not save external job to Firestore:', err)
  }

  return newJob
}

/**
 * Admin action: Update an existing external job listing
 */
export async function updateExternalJob(
  jobId: string,
  updates: Partial<ExternalJob>
): Promise<void> {
  const idx = defaultExternalJobs.findIndex((j) => j.id === jobId)
  if (idx !== -1) {
    defaultExternalJobs[idx] = { ...defaultExternalJobs[idx], ...updates, lastVerifiedAt: new Date().toISOString() }
  }

  try {
    await withTimeout(
      updateDoc(doc(db, 'external_jobs', jobId), {
        ...updates,
        lastVerifiedAt: new Date().toISOString(),
      }),
      2000
    )
  } catch (err) {
    console.warn('Could not update external job in Firestore:', err)
  }
}

/**
 * Admin action: Delete an external job listing
 */
export async function deleteExternalJob(jobId: string): Promise<void> {
  const idx = defaultExternalJobs.findIndex((j) => j.id === jobId)
  if (idx !== -1) {
    defaultExternalJobs.splice(idx, 1)
  }

  try {
    await withTimeout(deleteDoc(doc(db, 'external_jobs', jobId)), 2000)
  } catch (err) {
    console.warn('Could not delete external job from Firestore:', err)
  }
}

/**
 * Admin action: Toggle external source status (active / inactive)
 */
export async function toggleSourceStatus(sourceId: string, status: 'active' | 'inactive'): Promise<void> {
  const src = defaultSources.find((s) => s.id === sourceId)
  if (src) {
    src.status = status
    src.updatedAt = new Date().toISOString()
  }

  try {
    await withTimeout(
      updateDoc(doc(db, 'external_job_sources', sourceId), {
        status,
        updatedAt: new Date().toISOString(),
      }),
      2000
    )
  } catch (err) {
    console.warn('Could not update source status in Firestore:', err)
  }
}
