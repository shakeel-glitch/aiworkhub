/**
 * AI WORKHUB — EXTERNAL JOB AUTOMATION ENGINE
 * Core Domain Types & Firestore Collection Schemas
 */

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

export type SourceIntegrationType = 'rss' | 'api' | 'greenhouse' | 'lever' | 'csv' | 'custom'

export type SourceStatus = 'active' | 'inactive' | 'error' | 'syncing'

export type JobStatus = 'published' | 'pending_approval' | 'expired' | 'rejected'

/**
 * Collection: external_job_sources
 */
export interface ExternalJobSource {
  id: string
  name: string
  website: string
  integrationType: SourceIntegrationType
  endpointUrl: string
  encryptedCredentials?: string
  authHeaderName?: string
  permissionStatus: 'authorized' | 'partner_agreement' | 'public_feed' | 'manual_only'
  syncFrequencyMinutes: number
  status: SourceStatus
  lastSyncAt: string | null
  lastSuccessfulSyncAt: string | null
  errorCount: number
  lastErrorMessage: string | null
  totalJobsCount: number
  createdAt: string
  updatedAt: string
}

/**
 * Collection: external_jobs
 */
export interface ExternalJob {
  id: string // Format: `${sourceId}_${externalJobId}` or SHA-256 hash
  sourceId: string
  sourceName: string
  externalJobId: string
  title: string
  company: string
  blurb: string
  description: string
  category: AiJobCategory
  skills: string[]
  languages: string[]
  countryEligibility: string[] // e.g. ['India', 'United States', 'Global']
  isRemote: boolean
  location: string
  compensation: string | null // ONLY if published by source, never invented
  canonicalApplicationUrl: string // Validated original job URL
  status: JobStatus
  duplicateOf?: string | null
  clickCount: number
  publishedAt: string
  expiresAt: string | null
  lastVerifiedAt: string
  createdAt: string
  updatedAt: string
}

/**
 * Collection: job_categories
 */
export interface JobCategoryDoc {
  id: string
  name: AiJobCategory
  description: string
  keywords: string[]
  activeJobCount: number
}

/**
 * Collection: job_sync_logs
 */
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

/**
 * Collection: job_import_queue
 */
export interface JobImportQueueItem {
  id: string
  sourceId: string
  rawPayload: Record<string, unknown>
  status: 'pending' | 'processing' | 'completed' | 'failed'
  attempts: number
  error?: string
  queuedAt: string
}

/**
 * Collection: job_duplicates
 */
export interface JobDuplicateRecord {
  id: string
  canonicalJobId: string
  duplicateExternalId: string
  sourceId: string
  duplicateSourceId: string
  title: string
  company: string
  canonicalUrl: string
  similarityScore: number
  matchedFields: string[]
  detectedAt: string
}

/**
 * Collection: job_clicks
 */
export interface JobClickRecord {
  id: string
  jobId: string
  sourceId: string
  sourceName: string
  workerUid?: string
  targetUrl: string
  ipHash?: string
  userAgent?: string
  referrer?: string
  timestamp: string
}

/**
 * Collection: saved_external_jobs
 */
export interface SavedExternalJob {
  id: string
  workerUid: string
  jobId: string
  jobTitle: string
  company: string
  sourceName: string
  canonicalApplicationUrl: string
  savedAt: string
}

/**
 * Collection: worker_job_preferences
 */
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

/**
 * Collection: job_alerts
 */
export interface JobAlert {
  id: string
  workerUid: string
  jobId: string
  jobTitle: string
  sourceName: string
  category: AiJobCategory
  status: 'queued' | 'dispatched' | 'read'
  matchedOn: string[]
  createdAt: string
}

/**
 * Raw unparsed job returned from any source adapter
 */
export interface RawJobPayload {
  externalId: string
  title: string
  company?: string
  blurb?: string
  description?: string
  categoryHint?: string
  url: string
  location?: string
  isRemote?: boolean
  compensation?: string
  skills?: string[]
  languages?: string[]
  countryEligibility?: string[]
  publishedAt?: string
  expiresAt?: string
}
