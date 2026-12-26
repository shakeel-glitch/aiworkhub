/**
 * WorkHub V7 — Global Job Lifecycle Engine
 *
 * Coordinates job lifecycle state transitions:
 * discovered -> extracted -> verified -> active -> updated -> expired -> removed
 *
 * Multi-failure expiry policy: Requires at least 3 consecutive confirmed missing/404
 * signals over at least 48 hours before marking a job expired. Never expires jobs
 * on a single timeout, network glitch, or 5xx server error.
 */

import type { ExtractedJobRequisition } from './globalRequisitionExtractor'
import type { ExternalJob } from '../externalJobs'
import { eventBus } from './eventBus'
import { deduplicateJobs } from './deduplication'

export type JobLifecycleState =
  | 'discovered'
  | 'extracted'
  | 'verified'
  | 'active'
  | 'updated'
  | 'expired'
  | 'removed'

export interface TrackedJobRecord {
  job: ExternalJob
  state: JobLifecycleState
  version: number
  firstDiscoveredAt: string
  lastVerifiedAt: string
  consecutiveMissingCount: number
  firstMissingTime: number | null
  history: Array<{
    timestamp: string
    state: JobLifecycleState
    reason: string
  }>
}

const LIFECYCLE_STORAGE_KEY = 'aiwh_job_lifecycle_registry'

export class GlobalJobLifecycleEngine {
  private registry = new Map<string, TrackedJobRecord>() // canonicalJobId -> TrackedJobRecord

  constructor() {
    this.restore()
  }

  private restore() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(LIFECYCLE_STORAGE_KEY)
        if (stored) {
          const parsed = JSON.parse(stored) as TrackedJobRecord[]
          parsed.forEach((rec) => this.registry.set(rec.job.id, rec))
        }
      }
    } catch {}
  }

  private persist() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(
          LIFECYCLE_STORAGE_KEY,
          JSON.stringify(Array.from(this.registry.values()).slice(-500))
        )
      }
    } catch {}
  }

  /**
   * Processes a newly extracted job requisition.
   * If new, registers as active. If existing, updates version and checks for modifications.
   */
  public async processExtractedJob(extracted: ExtractedJobRequisition): Promise<ExternalJob> {
    const externalJob: ExternalJob = {
      id: extracted.id,
      sourceId: 'autonomous-crawler',
      sourceName: extracted.company,
      externalJobId: extracted.requisitionId || extracted.id,
      title: extracted.title,
      company: extracted.company,
      blurb: extracted.description.slice(0, 200),
      description: extracted.description,
      category: extracted.category,
      skills: extracted.skills,
      languages: extracted.languages,
      countryEligibility: extracted.countryEligibility,
      isRemote: extracted.isRemote,
      location: extracted.location,
      compensation: extracted.compensation,
      canonicalApplicationUrl: extracted.applicationUrl,
      status: 'published',
      clickCount: 0,
      publishedAt: extracted.publishedAt,
      expiresAt: null,
      lastVerifiedAt: new Date().toISOString(),
    }

    // Deduplication check
    const existingJobs = Array.from(this.registry.values()).map((r) => r.job)
    const dedupeResult = deduplicateJobs([...existingJobs, externalJob])

    const canonicalJob = dedupeResult.canonicalJobs.find(
      (j) => j.canonicalApplicationUrl === externalJob.canonicalApplicationUrl || j.id === externalJob.id
    ) || externalJob

    const existingRecord = this.registry.get(canonicalJob.id)

    if (existingRecord) {
      // Check for content change
      const isModified =
        existingRecord.job.title !== canonicalJob.title ||
        existingRecord.job.compensation !== canonicalJob.compensation ||
        existingRecord.job.skills.length !== canonicalJob.skills.length

      const nextState: JobLifecycleState = isModified ? 'updated' : 'active'
      existingRecord.state = nextState
      existingRecord.version++
      existingRecord.lastVerifiedAt = new Date().toISOString()
      existingRecord.consecutiveMissingCount = 0
      existingRecord.firstMissingTime = null
      existingRecord.job = canonicalJob

      existingRecord.history.push({
        timestamp: new Date().toISOString(),
        state: nextState,
        reason: isModified ? 'Job attributes updated from fresh crawl' : 'Re-verified active listing',
      })

      this.persist()
      await eventBus.publish('JOB_VERIFIED', canonicalJob, { source: 'job-lifecycle' })
      return canonicalJob
    }

    // New Requisition
    const newRecord: TrackedJobRecord = {
      job: canonicalJob,
      state: 'active',
      version: 1,
      firstDiscoveredAt: new Date().toISOString(),
      lastVerifiedAt: new Date().toISOString(),
      consecutiveMissingCount: 0,
      firstMissingTime: null,
      history: [
        {
          timestamp: new Date().toISOString(),
          state: 'active',
          reason: 'Initial autonomous crawl & extraction',
        },
      ],
    }

    this.registry.set(canonicalJob.id, newRecord)
    this.persist()

    await eventBus.publish('JOB_DISCOVERED', canonicalJob, { source: 'job-lifecycle' })
    await eventBus.publish('JOB_VERIFIED', canonicalJob, { source: 'job-lifecycle' })

    return canonicalJob
  }

  /**
   * Reports a job page verification failure (e.g. 404, page closed).
   * Enforces the 3-failure + 48-hour rule before marking as expired.
   */
  public reportMissingJob(jobId: string): { isExpiredNow: boolean; consecutiveFailures: number } {
    const record = this.registry.get(jobId)
    if (!record) return { isExpiredNow: false, consecutiveFailures: 0 }

    record.consecutiveMissingCount++
    if (!record.firstMissingTime) {
      record.firstMissingTime = Date.now()
    }

    const elapsedHours = (Date.now() - record.firstMissingTime) / (1000 * 60 * 60)

    // Strict multi-failure policy: >= 3 missing reports AND >= 48 hours elapsed
    if (record.consecutiveMissingCount >= 3 && elapsedHours >= 48) {
      record.state = 'expired'
      record.job.status = 'expired'
      record.job.expiresAt = new Date().toISOString()
      record.history.push({
        timestamp: new Date().toISOString(),
        state: 'expired',
        reason: `Confirmed expired after ${record.consecutiveMissingCount} checks over ${Math.round(elapsedHours)}h`,
      })
      this.persist()
      eventBus.publish('JOB_EXPIRED', record.job, { source: 'job-lifecycle' })
      return { isExpiredNow: true, consecutiveFailures: record.consecutiveMissingCount }
    }

    this.persist()
    return { isExpiredNow: false, consecutiveFailures: record.consecutiveMissingCount }
  }

  /**
   * Returns all currently active jobs eligible for the global search engine index.
   */
  public getActiveJobs(): ExternalJob[] {
    return Array.from(this.registry.values())
      .filter((r) => r.state === 'active' || r.state === 'updated')
      .map((r) => r.job)
  }

  public getRegistry(): TrackedJobRecord[] {
    return Array.from(this.registry.values())
  }
}

export const globalJobLifecycle = new GlobalJobLifecycleEngine()
